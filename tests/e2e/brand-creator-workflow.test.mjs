import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { mkdirSync } from "node:fs";
import { Client } from "pg";
import puppeteer from "puppeteer-core";
import { assertSafeE2EDatabase } from "../../scripts/e2e-db-safety.mjs";

const baseUrl = process.env.E2E_BASE_URL || "http://127.0.0.1:3111";
const brandEmail = "brand.e2e@yinstatop.test";
const creatorEmail = "creator.e2e@yinstatop.test";
const sampleCampaignTitle = "Yinstatop E2E Sample Campaign";
const signupPassword = process.env.E2E_SIGNUP_PASSWORD;
const brandPassword = process.env.E2E_BRAND_PASSWORD;
const creatorPassword = process.env.E2E_CREATOR_PASSWORD;
const chromePath = process.env.E2E_CHROME_PATH;
const screenshotDir = "artifacts/ui-redesign/release-qa";

let browser;
let page;
let database;
const pageErrors = [];
const apiErrors = [];

before(async () => {
  await assertSafeE2EDatabase();
  for (const [name, value] of [
    ["E2E_SIGNUP_PASSWORD", signupPassword],
    ["E2E_BRAND_PASSWORD", brandPassword],
    ["E2E_CREATOR_PASSWORD", creatorPassword],
    ["E2E_CHROME_PATH", chromePath],
    ["E2E_DATABASE_URL", process.env.E2E_DATABASE_URL],
  ]) {
    if (!value) throw new Error(`${name} must be set in the ignored local E2E environment file.`);
  }
  if (signupPassword.length < 8 || brandPassword.length < 12 || creatorPassword.length < 12) {
    throw new Error("E2E passwords do not meet the required local test password length.");
  }

  database = new Client({ connectionString: process.env.E2E_DATABASE_URL });
  await database.connect();
  const identity = await database.query(
    "SELECT current_database() AS database_name, host(inet_server_addr()) AS address"
  );
  assert.equal(identity.rows[0]?.database_name, "yinstatop_e2e");
  assert.ok(["127.0.0.1", "::1"].includes(identity.rows[0]?.address));

  browser = await puppeteer.launch({ executablePath: chromePath, headless: true, args: ["--no-sandbox"] });
  mkdirSync(screenshotDir, { recursive: true });
  page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    if (request.isInterceptResolutionHandled()) return;
    const url = new URL(request.url());
    const base = new URL(baseUrl);
    const local = url.protocol === base.protocol && url.port === base.port &&
      ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
    void (local ? request.continue() : request.abort()).catch(() => {});
  });
  await page.setViewport({ width: 1440, height: 1000 });
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("response", (response) => {
    if (response.url().startsWith(baseUrl) && response.url().includes("/api/") && response.status() >= 500) {
      apiErrors.push(`${response.status()} ${new URL(response.url()).pathname}`);
    }
  });
});

after(async () => {
  await page?.close().catch(() => {});
  await browser?.close().catch(() => {});
  await database?.end().catch(() => {});
});

async function navigate(path, viewportWidth = 1440) {
  await page.setViewport({ width: viewportWidth, height: 1000 });
  const response = await page.goto(new URL(path, baseUrl).toString(), { waitUntil: "domcontentloaded", timeout: 30000 });
  assert.equal(response?.status(), 200, `${path} should render successfully`);
  await page.waitForSelector("main h1", { visible: true, timeout: 15000 });
  return page.evaluate(() => ({
    url: location.pathname,
    width: document.documentElement.scrollWidth,
    heading: document.querySelector("h1")?.textContent?.trim() ?? "",
    text: document.body.innerText,
  }));
}

async function signup(role, email, name) {
  await navigate("/signup");
  await page.$$eval("button", (buttons, expectedRole) => {
    const target = buttons.find((button) => button.textContent?.trim() === expectedRole);
    if (!target) throw new Error(`Missing ${expectedRole} signup option.`);
    target.click();
  }, role === "BRAND" ? "Brand" : "Creator");
  await page.type("#name", name);
  await page.type("#email", email);
  await page.type("#password", signupPassword);
  await page.type("#confirmPassword", signupPassword);
  await page.click('button[type="submit"]');
  const destination = role === "BRAND" ? "/dashboard/brand" : "/dashboard/creator/onboarding";
  await page.waitForFunction((expected) => location.pathname === expected, { timeout: 30000 }, destination);
  if (role === "CREATOR") {
    await page.locator('::-p-text(Skip for now)').click();
    await page.waitForFunction(() => location.pathname === "/dashboard/creator", { timeout: 30000 });
  }
  const session = await api("/api/auth/me");
  assert.equal(session.status, 200);
  assert.equal(session.body.user.role, role);
}

async function login(email, password, role) {
  await navigate("/login");
  await page.type("#email", email);
  await page.type("#password", password);
  await page.click('button[type="submit"]');
  const destination = role === "BRAND" ? "/dashboard/brand" : "/dashboard/creator";
  await page.waitForFunction((expected) => location.pathname.startsWith(expected), { timeout: 30000 }, destination);
  const session = await api("/api/auth/me");
  assert.equal(session.status, 200);
  assert.equal(session.body.user.role, role);
}

async function logout() {
  const button = `[aria-label="Open ${locationRole()} account menu"]`;
  await page.waitForSelector(button, { visible: true });
  // A full signup navigation can render the header before hydration attaches its handler.
  for (let attempt = 0; attempt < 5; attempt++) {
    if (await page.$eval(button, (element) => element.getAttribute("aria-expanded") === "true")) break;
    await page.locator(button).click();
    try {
      await page.waitForSelector(`${button}[aria-expanded="true"]`, { timeout: 1500 });
      break;
    } catch { /* Allow hydration to finish before the next click. */ }
  }
  await page.waitForSelector(`${button}[aria-expanded="true"]`, { timeout: 10000 });
  await page.locator('button::-p-text(Sign out)').click();
  await page.waitForFunction(() => location.pathname === "/login", { timeout: 20000 });
}

function locationRole() {
  return page.url().includes("/dashboard/brand") ? "brand" : "creator";
}

async function api(path, method = "GET", body) {
  return page.evaluate(async ({ path, method, body }) => {
    const response = await fetch(path, {
      method,
      headers: body === undefined ? { Accept: "application/json" } : { "Content-Type": "application/json", Accept: "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    let payload;
    try { payload = await response.json(); } catch { payload = null; }
    return { status: response.status, body: payload };
  }, { path, method, body });
}

async function fillCampaignField(labelPrefix, value) {
  const filled = await page.evaluate(({ labelPrefix, value }) => {
    const label = [...document.querySelectorAll("label")].find((candidate) =>
      candidate.textContent?.trim().replace(/\s*\*\s*$/, "").startsWith(labelPrefix)
    );
    const field = label?.parentElement?.querySelector("input, textarea, select");
    if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) return false;
    const prototype = field instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : field instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }, { labelPrefix, value });
  assert.equal(filled, true, `campaign field ${labelPrefix} should exist`);
}

async function readDatabase(sql, values = []) {
  const result = await database.query(sql, values);
  return result.rows;
}

test("native email verification form preserves the same-origin CSRF header", async () => {
  await navigate(`/verify-email?token=${"a".repeat(64)}`);
  // Use a malformed placeholder at submission so the handler never checks a real challenge.
  await page.$eval('input[name="token"]', (input) => { input.value = "invalid"; });
  await page.type("#verify-password", "invalid-test-password");

  const [response] = await Promise.all([
    page.waitForResponse((reply) => new URL(reply.url()).pathname === "/api/auth/verify-email" && reply.request().method() === "POST"),
    page.click('form button[type="submit"]'),
  ]);

  const origin = new URL(baseUrl).origin;
  assert.equal(response.request().headers().origin, origin);
  assert.equal(response.request().headers().referer, `${origin}/`);
  if (process.env.APP_URL === origin) {
    assert.equal(response.status(), 303);
    assert.equal(new URL(response.headers().location, baseUrl).searchParams.get("status"), "invalid");
  }
});

test("authenticated Brand–Creator E2E workflow and role boundaries", { timeout: 300000 }, async () => {
  const runId = randomUUID();

  // Exercise normal signup and login for each role using throwaway identities in this isolated DB.
  await signup("BRAND", `brand-${runId}@yinstatop.test`, "E2E Signup Brand");
  await logout();
  await login(`brand-${runId}@yinstatop.test`, signupPassword, "BRAND");
  await logout();
  await signup("CREATOR", `creator-${runId}@yinstatop.test`, "E2E Signup Creator");
  await logout();
  await login(`creator-${runId}@yinstatop.test`, signupPassword, "CREATOR");
  await navigate("/dashboard/creator/settings");
  await page.waitForFunction(() => Boolean(Array.from(document.querySelectorAll("button,a")).find(element => element.textContent?.trim() === "Connect Instagram")));
  const settingsStatus = await api("/api/instagram/status");
  assert.equal(settingsStatus.status, 200);
  if (!settingsStatus.body.configured) {
    assert.equal(await page.$$eval("button", buttons => buttons.some(button => button.textContent?.trim() === "Connect Instagram" && button.disabled)), true);
  }
  assert.doesNotMatch(await page.$eval("main", main => main.innerText), /Add Instagram manually|Self-reported only|Follower count:\s*\d|Continue without connecting/);
  await navigate("/dashboard/creator/profile");
  assert.equal(await page.$("#creator-instagram"), null);
  await logout();

  // Brand pages and their server data requests are checked under a real Brand session.
  await login(brandEmail, brandPassword, "BRAND");
  const fixtures = await readDatabase(
    `SELECT bp.id AS brand_id,
            cp.id AS creator_id,
            cp.username AS username,
            c.id AS sample_campaign_id
       FROM "BrandProfile" bp
       JOIN "User" bu ON bu.id = bp."userId" AND bu.email = $1 AND bu.role = 'BRAND'
       CROSS JOIN "CreatorProfile" cp
       JOIN "User" cu ON cu.id = cp."userId" AND cu.email = $2 AND cu.role = 'CREATOR'
       JOIN "Campaign" c ON c."brandId" = bp.id AND c.title = $3
      LIMIT 1`,
    [brandEmail, creatorEmail, sampleCampaignTitle]
  );
  assert.equal(fixtures.length, 1, "seeded Brand, Creator, and campaign fixtures must exist");
  const fixture = fixtures[0];
  const existingFixtureActivity = await readDatabase(
    `SELECT
       (SELECT count(*)::int FROM "CampaignApplication" WHERE "campaignId" = $1 AND "creatorId" = $2) AS applications,
       (SELECT count(*)::int FROM "SavedCreator" WHERE "brandId" = $3 AND "creatorId" = $2) AS saves,
       (SELECT count(*)::int FROM "Conversation" WHERE "brandId" = $3 AND "creatorId" = $2) AS conversations`,
    [fixture.sample_campaign_id, fixture.creator_id, fixture.brand_id]
  );
  assert.deepEqual(
    existingFixtureActivity[0],
    { applications: 0, saves: 0, conversations: 0 },
    "fixtures have prior workflow activity; run the explicitly confirmed E2E reset before testing"
  );

  const brandRoutes = [
    ["/dashboard/brand", "Overview"],
    ["/dashboard/brand/campaigns", "Campaigns"],
    ["/dashboard/brand/campaigns/create", "Create Campaign"],
    [`/dashboard/brand/campaigns/${fixture.sample_campaign_id}`, sampleCampaignTitle],
    ["/dashboard/brand/rankings", "Creator Rankings"],
    ["/dashboard/brand/discover-creators", "Discover Creators"],
    [`/dashboard/brand/creators/${fixture.username}`, "Creator"],
    ["/dashboard/brand/saved-creators", "Saved Creators"],
    ["/dashboard/brand/applications", "Applications"],
    ["/dashboard/brand/collaborations", "Collaborations"],
    ["/dashboard/brand/messages", "Messages"],
    ["/dashboard/brand/analytics", "Analytics"],
    ["/dashboard/brand/billing", "Billing"],
    ["/dashboard/brand/profile", "Profile"],
    ["/dashboard/brand/settings", "Settings"],
    ["/dashboard/brand/notifications", "Notifications"],
  ];
  for (const [route, expectedHeading] of brandRoutes) {
    const result = await navigate(route);
    assert.ok(result.url.startsWith("/dashboard/brand"), `${route} must stay in the Brand workspace`);
    assert.match(result.text, new RegExp(expectedHeading, "i"), `${route} should show its expected content`);
    assert.equal(result.width, 1440, `${route} should not overflow at 1440px`);
  }
  for (const width of [375, 768, 1024, 1440, 1920]) {
    const result = await navigate("/dashboard/brand", width);
    assert.equal(result.width, width, `Brand overview should not overflow at ${width}px`);
    if ([375, 1440].includes(width)) await page.screenshot({ path: `${screenshotDir}/isolated-brand-${width}.png`, fullPage: true });
  }

  const brandOnly = await api("/api/creator/campaigns");
  assert.equal(brandOnly.status, 403, "Brand session must not access Creator APIs");

  // Create a published campaign using the authenticated Brand API from the browser session.
  const createdCampaignTitle = `E2E Apply Campaign ${runId}`;
  const campaignTitle = `${createdCampaignTitle} Edited`;
  await navigate("/dashboard/brand/campaigns/create");
  await fillCampaignField("Campaign Title", createdCampaignTitle);
  await fillCampaignField("Minimum Budget", "5000");
  await fillCampaignField("Maximum Budget", "15000");
  await page.locator('::-p-text(Instagram Reels)').click();
  await page.$$eval("button", (buttons) => {
    const published = buttons.find((button) => button.textContent?.trim() === "PUBLISHED");
    if (!published) throw new Error("Published campaign status option is missing.");
    published.click();
  });
  await page.click('button[type="submit"]');
  await page.waitForFunction(() => document.body.innerText.includes("Campaign created successfully!"), { timeout: 30000 });
  const createdCampaigns = await readDatabase('SELECT id, "minBudget", "maxBudget", status FROM "Campaign" WHERE "brandId" = $1 AND title = $2', [fixture.brand_id, createdCampaignTitle]);
  assert.equal(createdCampaigns.length, 1, "campaign form submission should persist the campaign");
  assert.equal(createdCampaigns[0].minBudget, 5000);
  assert.equal(createdCampaigns[0].maxBudget, 15000);
  assert.equal(createdCampaigns[0].status, "PUBLISHED");
  const campaignId = createdCampaigns[0].id;
  const campaignDetail = await navigate(`/dashboard/brand/campaigns/${campaignId}`);
  assert.match(campaignDetail.text, /₹\s*15,000/);
  await page.screenshot({ path: `${screenshotDir}/isolated-published-campaign.png` });
  const editResult = await api(`/api/brand/campaigns/${campaignId}`, "PATCH", { title: campaignTitle });
  assert.equal(editResult.status, 200, "Brand should be able to edit its own campaign");
  assert.equal((await readDatabase('SELECT id FROM "Campaign" WHERE id = $1 AND title = $2', [campaignId, campaignTitle])).length, 1);

  await logout();
  await navigate("/");
  const publicCampaigns = await page.$$eval("#campaigns article h3", (headings) => headings.map((heading) => heading.textContent));
  assert.ok(publicCampaigns.includes(campaignTitle), "the newly published Brand campaign should be visible to guests");
  await login(creatorEmail, creatorPassword, "CREATOR");
  const discovered = await api(`/api/creator/campaigns?search=${encodeURIComponent(campaignTitle)}`);
  assert.equal(discovered.status, 200);
  assert.ok(discovered.body.campaigns.some((campaign) => campaign.id === campaignId));
  const applicationResult = await api(`/api/creator/campaigns/${campaignId}/apply`, "POST", {
    message: "Applying from the isolated E2E workflow.",
    proposedPrice: 9000,
  });
  assert.equal(applicationResult.status, 200);
  const applicationId = applicationResult.body.application.id;
  assert.equal((await readDatabase('SELECT id FROM "CampaignApplication" WHERE id = $1 AND status = \'PENDING\'', [applicationId])).length, 1);
  assert.equal((await api("/api/brand/applications")).status, 403, "Creator session must not access Brand APIs");

  await logout();
  await login(brandEmail, brandPassword, "BRAND");
  const brandApplications = await api("/api/brand/applications");
  assert.equal(brandApplications.status, 200);
  assert.ok(brandApplications.body.applications.some((application) => application.id === applicationId));
  const approval = await api(`/api/brand/applications?id=${applicationId}`, "PATCH", { status: "ACCEPTED" });
  assert.equal(approval.status, 200);
  assert.equal((await readDatabase('SELECT id FROM "Collaboration" WHERE "campaignId" = $1 AND "creatorId" = (SELECT id FROM "CreatorProfile" WHERE "userId" = (SELECT id FROM "User" WHERE email = $2))', [campaignId, creatorEmail])).length, 1);

  await logout();
  await login(creatorEmail, creatorPassword, "CREATOR");
  const acceptedApplications = await api("/api/creator/applications");
  assert.equal(acceptedApplications.status, 200);
  assert.equal(acceptedApplications.body.applications.find((application) => application.id === applicationId)?.status, "ACCEPTED");

  // Rejection path uses a separate published campaign and verifies the persisted status.
  await logout();
  await login(brandEmail, brandPassword, "BRAND");
  const rejectedCampaignTitle = `E2E Reject Campaign ${runId}`;
  const rejectedCampaignResult = await api("/api/brand/campaigns", "POST", {
    title: rejectedCampaignTitle,
    categories: "Technology",
    platform: "Instagram",
    minBudget: 1000,
    maxBudget: 5000,
    totalBudget: 5000,
    status: "PUBLISHED",
  });
  assert.equal(rejectedCampaignResult.status, 200);
  const rejectedCampaignId = rejectedCampaignResult.body.campaign.id;
  await logout();
  await login(creatorEmail, creatorPassword, "CREATOR");
  const rejectedApplicationResult = await api(`/api/creator/campaigns/${rejectedCampaignId}/apply`, "POST", { message: "Second test application." });
  assert.equal(rejectedApplicationResult.status, 200);
  const rejectedApplicationId = rejectedApplicationResult.body.application.id;
  await logout();
  await login(brandEmail, brandPassword, "BRAND");
  assert.equal((await api(`/api/brand/applications?id=${rejectedApplicationId}`, "PATCH", { status: "REJECTED" })).status, 200);
  await logout();
  await login(creatorEmail, creatorPassword, "CREATOR");
  assert.equal((await api("/api/creator/applications")).body.applications.find((application) => application.id === rejectedApplicationId)?.status, "REJECTED");

  // Rankings, saved creators, invitations, and Brand-initiated messaging use the seeded Creator.
  await logout();
  await login(brandEmail, brandPassword, "BRAND");
  const rankingResult = await api("/api/creators/rankings?search=e2e-sample-creator");
  assert.equal(rankingResult.status, 200);
  assert.ok(rankingResult.body.creators.every((creator) => creator.id !== fixture.creator_id), "The unverified fixture must be excluded from verified rankings");
  assert.equal((await api("/api/brand/saved-creators", "POST", { creatorId: fixture.creator_id })).status, 200);
  assert.equal((await api("/api/brand/saved-creators")).body.savedCreators.some((saved) => saved.creatorId === fixture.creator_id), true);
  assert.equal((await readDatabase('SELECT id FROM "SavedCreator" WHERE "brandId" = $1 AND "creatorId" = $2', [fixture.brand_id, fixture.creator_id])).length, 1);

  const invitationResult = await api("/api/brand/campaign-invitations", "POST", {
    campaignId: fixture.sample_campaign_id,
    creatorId: fixture.creator_id,
    message: "Invitation from the isolated E2E run.",
    proposedPrice: 10000,
  });
  assert.equal(invitationResult.status, 200);
  const invitationId = invitationResult.body.invitation.id;
  assert.equal((await readDatabase('SELECT id FROM "CampaignApplication" WHERE id = $1 AND "brandId" = $2', [invitationId, fixture.brand_id])).length, 1);

  const messageText = `E2E message ${runId}`;
  assert.equal((await api("/api/brand/messages", "POST", { creatorId: fixture.creator_id, content: messageText })).status, 200);
  assert.equal((await readDatabase('SELECT id FROM "Message" WHERE content = $1 AND "senderRole" = \'BRAND\'', [messageText])).length, 1);

  await logout();
  await login(creatorEmail, creatorPassword, "CREATOR");
  const creatorApplications = await api("/api/creator/applications");
  assert.ok(creatorApplications.body.applications.some((application) => application.id === invitationId && application.status === "PENDING"));
  assert.equal((await api("/api/brand/messages")).status, 403);
  const creatorMessages = await navigate("/dashboard/creator/messages", 390);
  assert.equal(creatorMessages.width, 390, "Creator messages must fit a mobile viewport");
  await page.waitForFunction((text) => document.querySelector("main")?.innerText.includes(text), {}, messageText);
  const reply = `Creator reply ${runId}`;
  await page.type("#creator-message", reply);
  await page.click('main button[type="submit"]');
  await page.waitForFunction((text) => document.querySelector("main")?.innerText.includes(text), {}, reply);
  const mobileThread = await page.$eval('section[aria-label="Messaging workspace"]', (workspace) => ({
    scroll: workspace.scrollLeft,
    overflow: workspace.scrollWidth > workspace.clientWidth,
  }));
  assert.deepEqual(mobileThread, { scroll: 0, overflow: false }, "The conversation must fit its own panel after sending");
  await page.screenshot({ path: `${screenshotDir}/isolated-creator-messages-mobile.png` });
  const thread = await api(`/api/creator/messages?brandId=${fixture.brand_id}`);
  assert.equal(thread.status, 200);
  assert.deepEqual(thread.body.activeConversation.messages.map((item) => item.content), [messageText, reply]);

  await logout();
  await login(`creator-${runId}@yinstatop.test`, signupPassword, "CREATOR");
  assert.equal((await api(`/api/creator/messages?brandId=${fixture.brand_id}`)).status, 404, "An unrelated Creator must not read a conversation");
  assert.equal((await api("/api/creator/messages", "POST", { brandId: fixture.brand_id, content: "Unauthorized test" })).status, 404, "An unrelated Creator must not send into the conversation");
  await logout();
  await login(brandEmail, brandPassword, "BRAND");
  const received = await api(`/api/brand/messages?creatorId=${fixture.creator_id}`);
  assert.deepEqual(received.body.activeConversation.messages.map((item) => item.content), [messageText, reply]);
  assert.equal((await api("/api/creator/messages")).status, 403);
  await logout();
  const protectedPage = await navigate("/dashboard/brand");
  assert.equal(protectedPage.url, "/login", "logged-out users should be sent back to login from protected pages");

  assert.deepEqual(pageErrors, [], "browser should have no uncaught page errors");
  assert.deepEqual(apiErrors, [], "dashboard APIs should not return server errors during the workflow");
});
