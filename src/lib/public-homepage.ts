import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isTrustedAvatarUrl } from "@/lib/images/trusted-avatar-url";
import { RANKING_VERSION } from "@/lib/ranking/algorithm";
import { VERIFIED_INSTAGRAM_METRIC_SOURCES } from "@/lib/ranking/eligibility";
import { PUBLIC_HOME_PREVIEW_LIMIT } from "@/lib/public-homepage-rules";

export type PublicCreatorPreview = {
  username: string;
  displayName: string;
  instagramUsername: string;
  avatarUrl: string | null;
  niche: string | null;
  followers: number;
  engagementRate: number | null;
  position: number | null;
  score: number | null;
  rankingLabel: "Public ranking" | "Provisional ranking" | "Verified follower order";
};

type RankedCreatorRow = Omit<PublicCreatorPreview, "position" | "score" | "rankingLabel"> & {
  candidateCount: number;
  comparable: boolean;
  publicPosition: number;
  overallScore: number | null;
};

export type PublicCampaignPreview = {
  id: string;
  title: string;
  category: string | null;
  brandName: string;
  brandLogo: string | null;
  platform: string | null;
  minBudget: number | null;
  maxBudget: number | null;
  deadline: string | null;
  status: "PUBLISHED" | "ACTIVE";
};

const nonnegativeMetric = (value: number | null) => value != null && Number.isFinite(value) && value >= 0 ? value : null;
const positiveBudget = (value: number) => Number.isFinite(value) && value > 0 ? value : null;

async function queryPublicCreatorPreviews(username?: string) {
  const now = new Date();
  const snapshotCutoff = new Date(now.getTime() - 7 * 86_400_000);
  // Compare consenting creators using one saved algorithm run. The SQL orders the
  // complete public cohort before applying the four-row (or one-profile) limit.
  const rows = await prisma.$queryRaw<RankedCreatorRow[]>`
    WITH latest_run AS (
      SELECT max("calculatedAt") AS "calculatedAt"
      FROM "CreatorRanking"
      WHERE "algorithmVersion" = ${RANKING_VERSION}
        AND "calculatedAt" BETWEEN ${snapshotCutoff} AND ${now}
    ), eligible AS (
      SELECT
        creator.id,
        creator.username,
        COALESCE(NULLIF(trim(creator."displayName"), ''), creator.username) AS "displayName",
        account.username AS "instagramUsername",
        COALESCE(account."profilePictureUrl", creator."avatarUrl") AS "avatarUrl",
        NULLIF(trim(creator.niche), '') AS niche,
        snapshot.followers,
        snapshot."engagementRate",
        ranking."overallScore",
        ranking.position AS "storedPosition",
        (count(*) OVER ())::int AS "candidateCount",
        count(ranking."overallScore") OVER () >= 2 AS comparable
      FROM "InstagramPublicRankingConsent" consent
      JOIN "SocialAccount" account ON account.id = consent."socialAccountId"
        AND account."instagramAccountId" = consent."instagramAccountId"
      JOIN "CreatorProfile" creator ON creator.id = account."creatorId"
      JOIN "User" owner ON owner.id = creator."userId" AND owner.role = 'CREATOR'
      JOIN LATERAL (
        SELECT followers, "engagementRate"
        FROM "CreatorMetricSnapshot"
        WHERE "creatorId" = creator.id
          AND "metricSource" IN (${Prisma.join(VERIFIED_INSTAGRAM_METRIC_SOURCES)})
          AND "recordedAt" BETWEEN ${snapshotCutoff} AND ${now}
          AND followers >= 0
        ORDER BY "recordedAt" DESC, id DESC
        LIMIT 1
      ) snapshot ON true
      LEFT JOIN LATERAL (
        SELECT "overallScore", position
        FROM "CreatorRanking"
        WHERE "creatorId" = creator.id
          AND "calculatedAt" = (SELECT "calculatedAt" FROM latest_run)
          AND "algorithmVersion" = ${RANKING_VERSION}
          AND "overallScore" BETWEEN 0 AND 100
        ORDER BY position ASC NULLS LAST, id ASC
        LIMIT 1
      ) ranking ON true
      WHERE account.platform = 'INSTAGRAM' AND account.status = 'CONNECTED'
        AND (account."tokenExpiresAt" IS NULL OR account."tokenExpiresAt" > ${now})
        AND NULLIF(trim(creator.username), '') IS NOT NULL
    ), ordered AS (
      SELECT *, (row_number() OVER (
        ORDER BY CASE WHEN comparable THEN "overallScore" END DESC NULLS LAST,
          CASE WHEN comparable THEN "storedPosition" END ASC NULLS LAST,
          followers DESC, id ASC
      ))::int AS "publicPosition"
      FROM eligible
    )
    SELECT username, "displayName", "instagramUsername", "avatarUrl", niche, followers, "engagementRate",
      "candidateCount", comparable, "publicPosition", "overallScore"
    FROM ordered
    ${username === undefined ? Prisma.empty : Prisma.sql`WHERE username = ${username}`}
    ORDER BY "publicPosition"
    LIMIT ${username === undefined ? PUBLIC_HOME_PREVIEW_LIMIT : 1}
  `;
  return rows.map(({ comparable, candidateCount, publicPosition, overallScore, ...creator }): PublicCreatorPreview => {
    const ranked = comparable && overallScore !== null;
    return {
      ...creator,
      avatarUrl: isTrustedAvatarUrl(creator.avatarUrl) ? creator.avatarUrl : null,
      engagementRate: nonnegativeMetric(creator.engagementRate),
      position: ranked || candidateCount === 1 ? publicPosition : null,
      score: ranked ? overallScore : null,
      rankingLabel: ranked ? "Public ranking" : candidateCount === 1 ? "Provisional ranking" : "Verified follower order",
    };
  });
}

export function getPublicCreatorPreviews() {
  return queryPublicCreatorPreviews();
}

export async function getPublicCreatorPreview(username: string) {
  return (await queryPublicCreatorPreviews(username))[0] ?? null;
}

export async function getPublicCampaignPreviews(): Promise<PublicCampaignPreview[]> {
  const now = new Date();
  const campaigns = await prisma.campaign.findMany({
    where: {
      status: { in: ["PUBLISHED", "ACTIVE"] },
      brand: { user: { role: "BRAND" } },
      AND: [
        { OR: [{ applicationDeadline: null }, { applicationDeadline: { gte: now } }] },
        { OR: [{ endDate: null }, { endDate: { gt: now } }] },
      ],
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PUBLIC_HOME_PREVIEW_LIMIT,
    select: {
      id: true, status: true, title: true, categories: true, platform: true,
      minBudget: true, maxBudget: true, applicationDeadline: true,
      brand: { select: { companyName: true, avatarUrl: true } },
    },
  });

  return campaigns.flatMap((campaign) => {
    if (campaign.status !== "PUBLISHED" && campaign.status !== "ACTIVE") return [];
    return [{
      id: campaign.id,
      title: campaign.title,
      category: campaign.categories?.split(",").map((item) => item.trim()).find(Boolean) ?? null,
      brandName: campaign.brand.companyName?.trim() || "Brand",
      brandLogo: isTrustedAvatarUrl(campaign.brand.avatarUrl) ? campaign.brand.avatarUrl : null,
      platform: campaign.platform?.trim() || null,
      minBudget: positiveBudget(campaign.minBudget),
      maxBudget: positiveBudget(campaign.maxBudget),
      deadline: campaign.applicationDeadline?.toISOString() ?? null,
      status: campaign.status,
    }];
  });
}
