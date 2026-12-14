import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { hashPassword } from "../src/lib/auth/password.ts";
import { assertSafeE2EDatabase, getE2EChildEnvironment } from "./e2e-db-safety.mjs";

const identity = await assertSafeE2EDatabase();
const childEnvironment = getE2EChildEnvironment();
process.env.DATABASE_URL = childEnvironment.DATABASE_URL;
process.env.YINSTATOP_E2E = "1";

const brandPassword = process.env.E2E_BRAND_PASSWORD;
const creatorPassword = process.env.E2E_CREATOR_PASSWORD;
for (const [label, password] of [["E2E_BRAND_PASSWORD", brandPassword], ["E2E_CREATOR_PASSWORD", creatorPassword]]) {
  if (!password || password.length < 12) {
    throw new Error(`${label} must be set to a test-only password of at least 12 characters.`);
  }
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
const TEST_CAMPAIGN_TITLE = "Yinstatop E2E Sample Campaign";

async function upsertBrand() {
  const email = "brand.e2e@yinstatop.test";
  const passwordHash = await hashPassword(brandPassword);
  const user = await prisma.user.upsert({
    where: { email },
    update: { name: "E2E Sample Brand", passwordHash, role: "BRAND" },
    create: { name: "E2E Sample Brand", email, passwordHash, role: "BRAND" },
  });
  const profile = await prisma.brandProfile.upsert({
    where: { userId: user.id },
    update: { companyName: "E2E Sample Brand", industry: "Technology", website: "https://example.test" },
    create: { userId: user.id, companyName: "E2E Sample Brand", industry: "Technology", website: "https://example.test" },
  });
  return { user, profile };
}

async function upsertCreator() {
  const email = "creator.e2e@yinstatop.test";
  const passwordHash = await hashPassword(creatorPassword);
  const user = await prisma.user.upsert({
    where: { email },
    update: { name: "E2E Sample Creator", passwordHash, role: "CREATOR" },
    create: { name: "E2E Sample Creator", email, passwordHash, role: "CREATOR" },
  });
  const profile = await prisma.creatorProfile.upsert({
    where: { userId: user.id },
    update: {
      username: "e2e-sample-creator",
      displayName: "E2E Sample Creator",
      bio: "Local test creator profile.",
      niche: "Technology",
      location: "Test City",
      followers: 125000,
      engagementRate: 5.4,
      averageLikes: 6750,
      averageComments: 280,
      totalReach: 240000,
      isVerified: false,
    },
    create: {
      userId: user.id,
      username: "e2e-sample-creator",
      displayName: "E2E Sample Creator",
      bio: "Local test creator profile.",
      niche: "Technology",
      location: "Test City",
      followers: 125000,
      engagementRate: 5.4,
      averageLikes: 6750,
      averageComments: 280,
      totalReach: 240000,
      isVerified: false,
    },
  });

  await prisma.creatorMetricSnapshot.deleteMany({ where: { creatorId: profile.id } });
  const current = new Date();
  const previous = new Date(current);
  previous.setDate(previous.getDate() - 30);
  await prisma.creatorMetricSnapshot.createMany({
    data: [
      { creatorId: profile.id, followers: 100000, engagementRate: 4.9, averageLikes: 4900, averageComments: 210, totalReach: 190000, recordedAt: previous },
      { creatorId: profile.id, followers: 125000, engagementRate: 5.4, averageLikes: 6750, averageComments: 280, totalReach: 240000, recordedAt: current },
    ],
  });
  return { user, profile };
}

async function upsertCampaign(brandId) {
  const campaignData = {
    title: TEST_CAMPAIGN_TITLE,
    description: "Sample campaign in the isolated local E2E database.",
    product: "Sample product",
    objective: "Brand Awareness",
    targetAudience: "Technology enthusiasts",
    categories: "Technology",
    location: "India",
    platform: "Instagram",
    minFollowers: 10000,
    maxFollowers: 500000,
    minEngagementRate: 2,
    creatorsRequired: 3,
    minBudget: 10000,
    maxBudget: 30000,
    totalBudget: 30000,
    creatorBudget: 10000,
    deliverables: "Instagram Reel,Instagram Story",
    applicationDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    status: "PUBLISHED",
  };
  const existing = await prisma.campaign.findFirst({ where: { brandId, title: TEST_CAMPAIGN_TITLE } });
  if (existing) {
    return prisma.campaign.update({ where: { id: existing.id }, data: campaignData });
  }
  return prisma.campaign.create({ data: { ...campaignData, brandId } });
}

try {
  const { profile: brand } = await upsertBrand();
  const { profile: creator } = await upsertCreator();
  const campaign = await upsertCampaign(brand.id);
  console.log(`Seeded isolated E2E fixtures in ${identity.databaseName}: 1 Brand, 1 Creator, 2 metric snapshots, 1 published campaign.`);
  console.log(`Fixture campaign ID: ${campaign.id}; Creator ID: ${creator.id}.`);
} catch (error) {
  const code = typeof error?.code === "string" && /^[A-Z0-9_]+$/.test(error.code) ? error.code : "unknown error";
  throw new Error(`E2E seed failed (${code}). No credentials or database connection details were logged.`);
} finally {
  await prisma.$disconnect();
  await pool.end();
}
