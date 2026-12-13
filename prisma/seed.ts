/**
 * YINSTATOP DEVELOPMENT SEED — DEMO DATA ONLY
 *
 * This script inserts clearly-fictitious demo creator metrics for development
 * and smoke-testing. It does NOT represent real Instagram or social-platform
 * statistics, and it must NOT be run against a production database.
 *
 * It is idempotent: re-running it updates existing records instead of
 * duplicating them.
 */
import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is not defined");
}

if (process.env.YINSTATOP_E2E !== "1") {
  throw new Error("The legacy demo seed is disabled outside guarded E2E setup. Use `npm run e2e:seed`.");
}
const seedUrl = new URL(connectionString);
const seedHost = seedUrl.hostname.replace(/^\[|\]$/g, "").toLowerCase();
const seedDatabase = decodeURIComponent(seedUrl.pathname.replace(/^\//, ""));
if (
  !["localhost", "127.0.0.1", "::1"].includes(seedHost) ||
  seedDatabase !== "yinstatop_e2e" ||
  connectionString !== process.env.E2E_DATABASE_URL
) {
  throw new Error("The legacy demo seed is restricted to the local yinstatop_e2e database.");
}

const pool = new Pool({ connectionString });
const databaseIdentity = await pool.query(
  "SELECT current_database() AS database_name, inet_server_addr()::text AS server_address"
);
if (
  databaseIdentity.rows[0]?.database_name !== "yinstatop_e2e" ||
  !["127.0.0.1", "::1"].includes(databaseIdentity.rows[0]?.server_address)
) {
  await pool.end();
  throw new Error("The legacy demo seed refused a non-local database server.");
}
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

interface DemoCreator {
  email: string;
  displayName: string;
  username: string;
  bio: string;
  niche: string;
  location: string;
  avatarUrl?: string;
  portfolioUrl?: string;
  instagramUrl?: string;
  youtubeUrl?: string;
  tiktokUrl?: string;
  followers: number;
  engagementRate: number;
  averageLikes: number;
  averageComments: number;
  totalReach: number;
  isVerified: boolean;
}

const DEMO_CREATORS: DemoCreator[] = [
  {
    email: "aarushi@example.com",
    displayName: "Aarushi Verma",
    username: "aarushiverma",
    bio: "Fashion & lifestyle content creator based in Delhi.",
    niche: "Fashion",
    location: "Delhi, India",
    instagramUrl: "https://instagram.com/aarushiverma",
    youtubeUrl: "https://youtube.com/@aarushiverma",
    tiktokUrl: "https://tiktok.com/@aarushiverma",
    followers: 4800000,
    engagementRate: 4.2,
    averageLikes: 185000,
    averageComments: 4200,
    totalReach: 12000000,
    isVerified: true,
  },
  {
    email: "roshanmaurya2707@gmail.com",
    displayName: "Roshan Kumar",
    username: "roshankumar",
    bio: "Tech reviewer and gadget enthusiast.",
    niche: "Technology",
    location: "Mumbai, India",
    instagramUrl: "https://instagram.com/roshankumar.tech",
    youtubeUrl: "https://youtube.com/@roshankumartech",
    followers: 2800000,
    engagementRate: 6.8,
    averageLikes: 150000,
    averageComments: 3100,
    totalReach: 8500000,
    isVerified: false,
  },
  {
    email: "roshan123@gmail.com",
    displayName: "Roshan Maurya",
    username: "roshanmaurya",
    bio: "Fitness coach and nutrition guide.",
    niche: "Fitness",
    location: "Bangalore, India",
    instagramUrl: "https://instagram.com/roshan.fit",
    tiktokUrl: "https://tiktok.com/@roshan.fit",
    followers: 2100000,
    engagementRate: 7.5,
    averageLikes: 130000,
    averageComments: 2800,
    totalReach: 6200000,
    isVerified: false,
  },
  {
    email: "testbrand@example.com",
    displayName: "Test Brand Co",
    username: "testbrandco",
    bio: "Demo brand profile (BRAND role — excluded from creator rankings).",
    niche: "Lifestyle",
    location: "India",
    followers: 0,
    engagementRate: 0,
    averageLikes: 0,
    averageComments: 0,
    totalReach: 0,
    isVerified: false,
  },
];

const SNAPSHOT_GAP_DAYS = 30;

async function main() {
  console.log("Seeding demo creator data...");

  for (const creator of DEMO_CREATORS) {
    const user = await prisma.user.findUnique({ where: { email: creator.email } });
    if (!user) {
      console.warn(`Skipping ${creator.email}: user not found`);
      continue;
    }

    // Only CREATOR users (and explicitly demo rows) receive metrics.
    const profile = await prisma.creatorProfile.upsert({
      where: { userId: user.id },
      update: {
        username: creator.username,
        displayName: creator.displayName,
        bio: creator.bio,
        niche: creator.niche,
        location: creator.location,
        avatarUrl: creator.avatarUrl,
        portfolioUrl: creator.portfolioUrl,
        instagramUrl: creator.instagramUrl,
        youtubeUrl: creator.youtubeUrl,
        tiktokUrl: creator.tiktokUrl,
        followers: creator.followers,
        engagementRate: creator.engagementRate,
        averageLikes: creator.averageLikes,
        averageComments: creator.averageComments,
        totalReach: creator.totalReach,
        isVerified: creator.isVerified,
      },
      create: {
        userId: user.id,
        username: creator.username,
        displayName: creator.displayName,
        bio: creator.bio,
        niche: creator.niche,
        location: creator.location,
        avatarUrl: creator.avatarUrl,
        portfolioUrl: creator.portfolioUrl,
        instagramUrl: creator.instagramUrl,
        youtubeUrl: creator.youtubeUrl,
        tiktokUrl: creator.tiktokUrl,
        followers: creator.followers,
        engagementRate: creator.engagementRate,
        averageLikes: creator.averageLikes,
        averageComments: creator.averageComments,
        totalReach: creator.totalReach,
        isVerified: creator.isVerified,
      },
    });

    const now = new Date();
    const previous = new Date(now);
    previous.setDate(previous.getDate() - SNAPSHOT_GAP_DAYS);

    // Idempotent snapshots: delete and recreate for this demo seed run.
    await prisma.creatorMetricSnapshot.deleteMany({ where: { creatorId: profile.id } });

    const previousFollowers = Math.round(creator.followers * 0.85);
    const previousEngagement = Number((creator.engagementRate * 0.9).toFixed(2));

    await prisma.creatorMetricSnapshot.create({
      data: {
        creatorId: profile.id,
        followers: previousFollowers,
        engagementRate: previousEngagement,
        averageLikes: Math.round(creator.averageLikes * 0.8),
        averageComments: Math.round(creator.averageComments * 0.8),
        totalReach: Math.round(creator.totalReach * 0.8),
        recordedAt: previous,
      },
    });

    await prisma.creatorMetricSnapshot.create({
      data: {
        creatorId: profile.id,
        followers: creator.followers,
        engagementRate: creator.engagementRate,
        averageLikes: creator.averageLikes,
        averageComments: creator.averageComments,
        totalReach: creator.totalReach,
        recordedAt: now,
      },
    });

    console.log(`Seeded creator profile for ${user.name} (${user.email})`);
  }

  console.log("Demo seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
