import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { test } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import puppeteer from "puppeteer-core";
import { assertSafeE2EDatabase } from "../../scripts/e2e-db-safety.mjs";
import { hashPassword } from "../../src/lib/auth/password.ts";

const base = new URL(process.env.E2E_BASE_URL ?? "http://127.0.0.1:3111");
const evidence = "artifacts/ui-redesign/public-homepage-qa";
const selectors = { rankings: "#rankings article", campaigns: "#campaigns article" };
const DAY_MS = 86_400_000;

async function clickLink(page, scope, label) {
  await page.waitForFunction((selector, text) => Array.from(document.querySelectorAll(`${selector} a`)).some((entry) => entry.textContent.trim().startsWith(text)), { timeout: 15000 }, scope, label);
  const link = await page.$$eval(`${scope} a`, (links, text) => links.find((entry) => entry.textContent.trim().startsWith(text))?.href ?? null, label);
  assert.ok(link, `${label} is present`);
  await page.locator(`${scope} a::-p-text(${label})`).click();
  return new URL(link);
}

test("public homepage queries, privacy, navigation and role-aware return paths", { timeout: 180_000 }, async () => {
  await assertSafeE2EDatabase();
  assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(base.hostname));
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.E2E_DATABASE_URL }) });
  const prefix = `homepage-qa-${randomUUID()}`;
  const now = Date.now();
  const password = `Qa!${randomUUID()}`;
  const passwordHash = await hashPassword(password);
  let browser;
  const createPage = async () => {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      const local = new URL(request.url()).origin === base.origin;
      void (local ? request.continue() : request.abort()).catch(() => {});
    });
    return page;
  };

  try {
    browser = await puppeteer.launch({ executablePath: process.env.E2E_CHROME_PATH, headless: true, args: ["--no-sandbox"] });
    const guest = await createPage();
    const errors = [];
    guest.on("pageerror", (error) => errors.push(error.name));
    await guest.goto(base.href, { waitUntil: "networkidle2" });
    assert.match(await guest.$eval("#rankings", (section) => section.textContent), /No public rankings yet/);
    if (!(await prisma.campaign.count())) {
      assert.match(await guest.$eval("#campaigns", (section) => section.textContent), /No open campaigns yet/);
    }

    const brand = await prisma.user.create({ data: { email: `${prefix}-brand@example.test`, name: "Homepage QA Brand", passwordHash, role: "BRAND", brandProfile: { create: { companyName: "Homepage QA Brand" } } }, include: { brandProfile: true } });
    const rankTime = new Date(now - 2000);
    const fixtureCreator = async (index, { optIn = true, source = "meta_unified", expires = now + DAY_MS, recordedAt = now - 3000, idMatches = true } = {}) => {
      const user = await prisma.user.create({
        data: {
          email: `${prefix}-creator-${index}@example.test`, name: `Internal account #${index}`, role: "CREATOR", passwordHash,
          creatorProfile: { create: {
            username: `${prefix}-${index}`, displayName: `Homepage QA Creator ${index}`, niche: "Technology",
            metrics: { create: { followers: 1000 + index, engagementRate: index === 2 ? null : 0, metricSource: source, recordedAt: new Date(recordedAt) } },
            rankings: { create: { overallScore: index > 6 ? 100 : 100 - index, position: index, calculatedAt: rankTime, algorithmVersion: "yinstatop-v1", dataCompleteness: 100 } },
            socialAccounts: { create: {
              instagramAccountId: `${prefix}-instagram-${index}`, username: `preview.qa.${index}`, encryptedAccessToken: "fixture-only-not-a-token",
              tokenExpiresAt: new Date(expires), grantedPermissions: ["instagram_basic", "instagram_manage_insights"], shareInsightsWithBrands: true,
              ...(optIn && { publicRankingConsent: { create: { instagramAccountId: `${prefix}-instagram-${idMatches ? index : "other"}` } } }),
            } },
          } },
        },
        include: { creatorProfile: true },
      });
      return user;
    };
    const creator = await fixtureCreator(1);
    for (const index of [2, 3, 4, 5, 6]) await fixtureCreator(index);
    await fixtureCreator(7, { optIn: false });
    await fixtureCreator(8, { source: "self_reported" });
    await fixtureCreator(9, { expires: now - DAY_MS });
    await fixtureCreator(10, { recordedAt: now - 8 * DAY_MS });
    await fixtureCreator(11, { idMatches: false });

    const seedCampaign = (title, status, minutes, { deadline = now + 7 * DAY_MS, end = now + 14 * DAY_MS } = {}) => prisma.campaign.create({ data: {
      brandId: brand.brandProfile.id, title, status, platform: "Instagram", categories: "Technology, Fashion",
      minBudget: 10000, maxBudget: 25000, totalBudget: 990000001,
      createdAt: new Date(now + minutes * 60_000), applicationDeadline: new Date(deadline), endDate: new Date(end),
    } });
    const openCampaigns = [];
    for (let index = 1; index <= 6; index++) {
      openCampaigns.push(await seedCampaign(`Homepage QA Campaign ${index}`, index === 5 ? "ACTIVE" : "PUBLISHED", index));
    }
    await seedCampaign("Hide draft", "DRAFT", 12);
    await seedCampaign("Hide cancelled", "CANCELLED", 11);
    await seedCampaign("Hide paused", "PAUSED", 10);
    await seedCampaign("Hide closed", "COMPLETED", 9);
    await seedCampaign("Hide expired", "PUBLISHED", 8, { deadline: now - DAY_MS });
    await seedCampaign("Hide ended", "PUBLISHED", 7, { end: now - DAY_MS });

    await guest.goto(base.href, { waitUntil: "networkidle2" });
    const names = await guest.$$eval(`${selectors.rankings} h3`, (elements) => elements.map(({ textContent }) => textContent));
    assert.deepEqual(names, [1, 2, 3, 4].map((index) => `Homepage QA Creator ${index}`));
    const rankingText = await guest.$eval("#rankings", (section) => section.innerText);
    assert.match(rankingText, /99\.0/);
    assert.match(rankingText, /0\.0%/);
    assert.match(rankingText, /Unavailable/);
    assert.equal((await guest.content()).includes("fixture-only-not-a-token"), false);
    assert.equal((await guest.content()).includes("990000001"), false);
    const titles = () => guest.$$eval(`${selectors.campaigns} h3`, (elements) => elements.map(({ textContent }) => textContent));
    assert.deepEqual(await titles(), [6, 5, 4, 3].map((index) => `Homepage QA Campaign ${index}`));
    assert.match(await guest.$eval("#campaigns", (section) => section.innerText), /₹10,000–₹25,000/);

    const newlyPublished = await seedCampaign("Homepage QA Newly Published", "DRAFT", 13);
    await prisma.campaign.update({ where: { id: newlyPublished.id }, data: { status: "PUBLISHED" } });
    await guest.reload({ waitUntil: "networkidle2" });
    assert.equal((await titles())[0], newlyPublished.title);
    await prisma.campaign.update({ where: { id: newlyPublished.id }, data: { status: "DRAFT" } });

    mkdirSync(evidence, { recursive: true });
    for (const [width, columns] of [[390, 1], [768, 2], [1440, 4]]) {
      await guest.setViewport({ width, height: 1000 });
      await guest.goto(base.href, { waitUntil: "networkidle2" });
      for (const section of ["rankings", "campaigns"]) {
        if (width < 1024) await guest.click('button[aria-label="Open navigation"]');
        const nav = width < 1024 ? "Mobile navigation" : "Main navigation";
        await guest.click(`header nav[aria-label="${nav}"] a[href="/#${section}"]`);
        await guest.waitForFunction((id) => {
          const element = document.getElementById(id);
          const top = element?.getBoundingClientRect().top ?? 0;
          return location.hash === `#${id}` && top >= 70 && top <= 110 && !document.querySelector('[aria-label="Mobile navigation"]');
        }, { timeout: 7000 }, section);
        assert.equal(await guest.$eval(`#${section} article`, (card) => getComputedStyle(card.parentElement).gridTemplateColumns.split(" ").length), columns);
        assert.equal(await guest.evaluate(() => document.documentElement.scrollWidth), width);
        await guest.screenshot({ path: `${evidence}/${section}-${width}.png` });
      }
    }
    assert.deepEqual(errors, []);
    await guest.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    assert.equal(await guest.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), "auto");
    await guest.locator('input[placeholder="Search names or niches"]').fill("Homepage QA Creator 2");
    await guest.locator('button::-p-text(Search creators)').click();
    await guest.waitForFunction(() => document.querySelectorAll("#rankings article").length === 1);
    assert.match(await guest.$eval("#rankings article h3", (h) => h.textContent), /Creator 2/);
    await guest.locator('button::-p-text(Clear search)').click();
    await guest.waitForFunction(() => document.querySelectorAll("#rankings article").length === 4);

    const profilePath = `/creator-preview/${creator.creatorProfile.username}`;
    const profileLink = await clickLink(guest, "#rankings article:first-child", "View profile");
    assert.equal(profileLink.pathname, "/login");
    assert.equal(profileLink.searchParams.get("callbackUrl"), profilePath);
    await guest.waitForFunction(() => location.pathname === "/login");
    await guest.locator("#email").fill(creator.email);
    await guest.locator("#password").fill(password);
    await guest.locator('button[type="submit"]').click();
    await guest.waitForFunction((path) => location.pathname === path, {}, profilePath);
    await guest.waitForSelector("main article h3");
    assert.match(await guest.$eval("main article h3", (h) => h.textContent), /Homepage QA Creator 1/);
    await guest.click('header nav a[href="/#campaigns"]');
    await guest.waitForFunction(() => location.pathname === "/" && location.hash === "#campaigns");
    const apply = await clickLink(guest, "#campaigns article:first-child", "Apply now");
    assert.equal(apply.pathname, `/dashboard/creator/campaigns/${openCampaigns.at(-1).id}/apply`);

    const brandPage = await createPage();
    await brandPage.goto(base.href, { waitUntil: "networkidle2" });
    const allCampaigns = await clickLink(brandPage, "#campaigns", "View all campaigns");
    assert.equal(allCampaigns.searchParams.get("callbackUrl"), "/dashboard/creator/discover-campaigns");
    await brandPage.locator("#email").fill(brand.email);
    await brandPage.locator("#password").fill(password);
    await brandPage.locator('button[type="submit"]').click();
    await brandPage.waitForFunction(() => location.pathname === "/dashboard/brand/campaigns");
    await brandPage.goto(base.href, { waitUntil: "networkidle2" });
    assert.equal((await clickLink(brandPage, "#rankings", "View all rankings")).pathname, "/dashboard/brand/rankings");

    const publicAccount = await prisma.socialAccount.findFirstOrThrow({ where: { creator: { userId: creator.id } }, select: { id: true } });
    await prisma.instagramPublicRankingConsent.delete({ where: { socialAccountId: publicAccount.id } });
    await brandPage.goto(base.href, { waitUntil: "networkidle2" });
    assert.equal((await brandPage.$$eval(`${selectors.rankings} h3`, (items) => items.map(({ textContent }) => textContent))).includes("Homepage QA Creator 1"), false);
    const revoked = await brandPage.goto(new URL(profilePath, base), { waitUntil: "networkidle2" });
    assert.equal(revoked.status(), 404);
  } finally {
    await browser?.close();
    await prisma.user.deleteMany({ where: { email: { startsWith: `${prefix}-`, endsWith: "@example.test" } } });
    await prisma.$disconnect();
  }
});
