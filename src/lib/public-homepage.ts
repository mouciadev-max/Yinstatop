import { prisma } from "@/lib/prisma";
import { VERIFIED_INSTAGRAM_METRIC_SOURCES } from "@/lib/ranking/eligibility";
import { isPublicCampaignEligible, PUBLIC_HOME_PREVIEW_LIMIT, rankPublicPreview } from "@/lib/public-homepage-rules";

export const PUBLIC_PREVIEW_LIMIT = PUBLIC_HOME_PREVIEW_LIMIT;
const METRICS_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export type PublicCreatorPreview = {
  username: string;
  displayName: string;
  instagramUsername: string | null;
  avatarUrl: string | null;
  niche: string;
  followers: number;
  engagementRate: number | null;
  position: number | null;
  rankingLabel: string;
};

export type PublicCampaignPreview = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  brandName: string | null;
  brandLogo: string | null;
  minBudget: number | null;
  maxBudget: number | null;
  deadline: string | null;
};

export async function getPublicCreatorPreviews(): Promise<PublicCreatorPreview[]> {
  const now = new Date();
  const snapshotCutoff = new Date(now.getTime() - METRICS_MAX_AGE_MS);
  const latestRun = await prisma.creatorRanking.findFirst({
    orderBy: { calculatedAt: "desc" },
    select: { calculatedAt: true },
  });
  const runIsFresh = Boolean(latestRun && now.getTime() - latestRun.calculatedAt.getTime() <= METRICS_MAX_AGE_MS);

  const profiles = await prisma.creatorProfile.findMany({
    where: {
      user: { role: "CREATOR" },
      username: { not: null },
      socialAccounts: {
        some: { platform: "INSTAGRAM", status: "CONNECTED", shareInsightsWithBrands: true },
      },
      metrics: {
        some: {
          metricSource: { in: [...VERIFIED_INSTAGRAM_METRIC_SOURCES] },
          recordedAt: { gte: snapshotCutoff },
          followers: { not: null },
        },
      },
    },
    select: {
      username: true,
      displayName: true,
      avatarUrl: true,
      niche: true,
      user: { select: { name: true } },
      socialAccounts: {
        where: { platform: "INSTAGRAM", status: "CONNECTED", shareInsightsWithBrands: true },
        take: 1,
        select: { username: true },
      },
      metrics: {
        where: {
          metricSource: { in: [...VERIFIED_INSTAGRAM_METRIC_SOURCES] },
          recordedAt: { gte: snapshotCutoff },
          followers: { not: null },
        },
        orderBy: { recordedAt: "desc" },
        take: 1,
        select: { followers: true, engagementRate: true, recordedAt: true },
      },
      rankings: runIsFresh && latestRun
        ? { where: { calculatedAt: latestRun.calculatedAt }, take: 1, select: { overallScore: true, position: true } }
        : { take: 0, select: { overallScore: true, position: true } },
    },
  });

  const eligible = profiles.filter((profile) => profile.username && profile.metrics[0]?.followers != null);
  const canCompareScores = runIsFresh && eligible.length > 1 && eligible.every((profile) => profile.rankings[0]?.overallScore != null);
  const ranked = rankPublicPreview(eligible.map((profile) => ({
    profile,
    followers: profile.metrics[0]!.followers!,
    score: profile.rankings[0]?.overallScore ?? null,
    tieBreaker: profile.username ?? "",
  })), canCompareScores);

  return ranked.map(({ item: { profile }, position, rankingLabel }) => {
    return {
      username: profile.username!,
      displayName: profile.displayName?.trim() || profile.user.name,
      instagramUsername: profile.socialAccounts[0]?.username ?? null,
      avatarUrl: profile.avatarUrl,
      niche: profile.niche?.trim() || "Creator",
      followers: profile.metrics[0]!.followers!,
      engagementRate: profile.metrics[0]?.engagementRate ?? null,
      position,
      rankingLabel,
    };
  });
}

export async function getPublicCampaignPreviews(): Promise<PublicCampaignPreview[]> {
  const now = new Date();
  const campaigns = await prisma.campaign.findMany({
    where: {
      status: { in: ["PUBLISHED", "ACTIVE"] },
      AND: [
        { OR: [{ applicationDeadline: null }, { applicationDeadline: { gte: now } }] },
        { OR: [{ endDate: null }, { endDate: { gt: now } }] },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: PUBLIC_PREVIEW_LIMIT,
    select: {
      id: true,
      status: true,
      title: true,
      description: true,
      categories: true,
      minBudget: true,
      maxBudget: true,
      applicationDeadline: true,
      endDate: true,
      brand: { select: { companyName: true, avatarUrl: true } },
    },
  });

  return campaigns.filter((campaign) => isPublicCampaignEligible(campaign, now)).map((campaign) => ({
    id: campaign.id,
    title: campaign.title,
    description: campaign.description?.trim() || null,
    category: campaign.categories?.split(",").map((item) => item.trim()).filter(Boolean)[0] ?? null,
    brandName: campaign.brand.companyName?.trim() || null,
    brandLogo: campaign.brand.avatarUrl,
    minBudget: campaign.minBudget > 0 ? campaign.minBudget : null,
    maxBudget: campaign.maxBudget > 0 ? campaign.maxBudget : null,
    deadline: campaign.applicationDeadline?.toISOString() ?? null,
  }));
}
