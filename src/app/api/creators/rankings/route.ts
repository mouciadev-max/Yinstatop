import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasComparableRankingCohort } from "@/lib/ranking/algorithm";
import { VERIFIED_INSTAGRAM_METRIC_SOURCES } from "@/lib/ranking/eligibility";

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const MAX_DISCOVERY_CREATORS = 200;
const NICHE_ALL = "All";
type Snapshot = { followers: number | null; engagementRate: number | null; averageLikes: number | null; averageComments: number | null; totalReach: number | null; reach: number | null; views: number | null; recordedAt: Date };
type SortMetric = "followers" | "popularity" | "engagement" | "growth" | "reach" | "views" | "overall";

function parsePositiveInt(value: string | null, fallback: number, max?: number): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) return fallback;
  return max ? Math.min(parsed, max) : parsed;
}

function growthFromSnapshots(snapshots: Snapshot[], now: number): number | null {
  const latest = snapshots.find((snapshot) => snapshot.followers != null);
  if (!latest || now - latest.recordedAt.getTime() > 7 * 86400_000 || latest.followers == null) return null;
  const previous = snapshots.find((snapshot) => snapshot.followers != null && snapshot.recordedAt.getTime() <= latest.recordedAt.getTime() - 7 * 86400_000);
  if (!previous || previous.followers == null || previous.followers <= 0) return null;
  return ((latest.followers - previous.followers) / previous.followers) * 100;
}

function byNullableMetric<T>(getValue: (item: T) => number | null, direction: "asc" | "desc" = "desc") {
  return (a: T, b: T) => {
    const left = getValue(a);
    const right = getValue(b);
    if (left == null && right != null) return 1;
    if (left != null && right == null) return -1;
    if (left != null && right != null && left !== right) return direction === "desc" ? right - left : left - right;
    return String((a as { id: string }).id).localeCompare(String((b as { id: string }).id));
  };
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const niche = searchParams.get("niche") || NICHE_ALL;
    const requestedSort = searchParams.get("sort") || "overall";
    const sort = requestedSort as SortMetric;
    const page = parsePositiveInt(searchParams.get("page"), 1);
    const limit = parsePositiveInt(searchParams.get("limit"), DEFAULT_LIMIT, MAX_LIMIT);
    const viewer = await getCurrentUser();
    if (!viewer) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
    }

    const validSorts: SortMetric[] = ["followers", "engagement", "overall", "growth", "popularity", "reach", "views"];
    if (!validSorts.includes(sort)) {
      return NextResponse.json({ error: `Invalid sort. Use one of: ${validSorts.join(", ")}` }, { status: 400 });
    }

    const activeInstagram = { platform: "INSTAGRAM", status: "CONNECTED" as const, OR: [{ tokenExpiresAt: null }, { tokenExpiresAt: { gt: new Date() } }] };
    const where: Record<string, unknown> = {
      user: { role: "CREATOR" },
      socialAccounts: { some: activeInstagram },
    };
    // Brand and public discovery only includes Creators who opted into metric sharing.
    // A Creator can always see their own connected profile, even when it is private.
    if (viewer?.role !== "CREATOR") {
      where.socialAccounts = { some: { ...activeInstagram, shareInsightsWithBrands: true } };
    } else {
      where.AND = [{ OR: [
        { userId: viewer.id },
        { socialAccounts: { some: { ...activeInstagram, shareInsightsWithBrands: true } } },
      ] }];
    }
    if (niche && niche !== NICHE_ALL) where.niche = niche;
    if (search) where.OR = [
      { displayName: { contains: search, mode: "insensitive" } },
      { username: { contains: search, mode: "insensitive" } },
      { niche: { contains: search, mode: "insensitive" } },
    ];

    const latestRankingRun = await prisma.creatorRanking.findFirst({ orderBy: { calculatedAt: "desc" }, select: { calculatedAt: true } });
    const creators = await prisma.creatorProfile.findMany({
      where,
      include: {
        user: { select: { id: true, name: true } },
        socialAccounts: { where: activeInstagram, select: { shareInsightsWithBrands: true } },
        rankings: { where: { calculatedAt: latestRankingRun?.calculatedAt ?? new Date(0) }, take: 1 },
      },
      orderBy: [{ followers: "desc" }, { username: "asc" }],
      take: MAX_DISCOVERY_CREATORS,
    });
    const creatorIds = creators.map((creator) => creator.id);
    const snapshots = creatorIds.length ? await prisma.creatorMetricSnapshot.findMany({
      where: { creatorId: { in: creatorIds }, metricSource: { in: [...VERIFIED_INSTAGRAM_METRIC_SOURCES] } },
      orderBy: [{ creatorId: "asc" }, { recordedAt: "desc" }],
      select: { creatorId: true, followers: true, engagementRate: true, averageLikes: true, averageComments: true, totalReach: true, reach: true, views: true, recordedAt: true },
    }) : [];
    const snapshotsByCreator = new Map<string, Snapshot[]>();
    for (const snapshot of snapshots) {
      const items = snapshotsByCreator.get(snapshot.creatorId) ?? [];
      items.push(snapshot);
      snapshotsByCreator.set(snapshot.creatorId, items);
    }

    const now = Date.now();
    const items = creators.map((creator) => {
      const history = snapshotsByCreator.get(creator.id) ?? [];
      const latest = history[0];
      const shareInsights = creator.socialAccounts.some((account) => account.shareInsightsWithBrands);
      const ownProfile = creator.user.id === viewer?.id;
      const ranking = creator.rankings[0];
      const canShareMetrics = shareInsights || ownProfile;
      return {
        id: creator.id,
        username: creator.username ?? "",
        displayName: creator.displayName ?? creator.user.name ?? "",
        name: creator.displayName ?? creator.user.name ?? "",
        niche: creator.niche ?? "",
        avatarUrl: creator.avatarUrl ?? null,
        creatorUsername: creator.username ?? "",
        followers: latest?.followers ?? null,
        metricFresh: Boolean(latest && now - latest.recordedAt.getTime() <= 7 * 86400_000),
        metricUpdatedAt: latest?.recordedAt.toISOString() ?? null,
        engagementRate: canShareMetrics ? latest?.engagementRate ?? null : null,
        growthPercentage: canShareMetrics ? growthFromSnapshots(history, now) : null,
        reach: canShareMetrics ? latest?.reach ?? null : null,
        views: canShareMetrics ? latest?.views ?? null : null,
        averageLikes: canShareMetrics ? latest?.averageLikes ?? null : null,
        averageComments: canShareMetrics ? latest?.averageComments ?? null : null,
        totalReach: canShareMetrics ? latest?.totalReach ?? latest?.reach ?? null : null,
        isVerified: creator.isVerified,
        instagramConnected: creator.socialAccounts.length > 0,
        ownProfile,
        score: canShareMetrics ? ranking?.overallScore ?? null : null,
        rankingPosition: canShareMetrics ? ranking?.position ?? null : null,
        dataCompleteness: canShareMetrics ? ranking?.dataCompleteness ?? null : null,
      };
    });

    // Overall score is shown only when this viewer's visible cohort has at least
    // two scores from the same ranking run. Otherwise discover by actual followers.
    const scoreCount = items.filter((item) => item.metricFresh && item.score != null).length;
    const validOverallCohort = Boolean(
      latestRankingRun && now - latestRankingRun.calculatedAt.getTime() <= 7 * 86400_000 &&
      hasComparableRankingCohort(scoreCount)
    );
    const metricForSort = (item: typeof items[number]): number | null => {
      switch (sort) {
        case "engagement": return item.metricFresh ? item.engagementRate : null;
        case "growth": return item.growthPercentage;
        case "reach": return item.metricFresh ? item.reach : null;
        case "views": return item.metricFresh ? item.views : null;
        case "overall": return validOverallCohort ? item.score : item.metricFresh ? item.followers : null;
        default: return item.metricFresh ? item.followers : null;
      }
    };
    items.sort(byNullableMetric(metricForSort));
    const eligibleCount = items.filter((item) => metricForSort(item) != null).length;
    const rankingPending = (sort === "overall" && !validOverallCohort) || !hasComparableRankingCohort(eligibleCount);
    const pageStart = (page - 1) * limit;
    const pageItems = items.slice(pageStart, pageStart + limit);
    const valueCount = items.filter((candidate) => metricForSort(candidate) != null).length;
    const rankedItems = pageItems.map((item) => {
      const itemHasValue = metricForSort(item) != null;
      const metricPosition = itemHasValue ? items.filter((candidate) => metricForSort(candidate) != null && byNullableMetric(metricForSort)(candidate, item) < 0).length + 1 : null;
      const overallFallback = sort === "overall" && !validOverallCohort;
      const rankingState = !itemHasValue ? "UNAVAILABLE" : valueCount === 1 ? "PROVISIONAL" : overallFallback ? "DISCOVERY_ORDER" : "COMPARATIVE";
      return {
        id: item.id,
        rank: rankingState === "UNAVAILABLE" || rankingState === "DISCOVERY_ORDER" ? null : metricPosition,
        rankingState,
        username: item.username,
        displayName: item.displayName,
        name: item.name,
        niche: item.niche,
        profileImage: item.avatarUrl ?? undefined,
        avatarUrl: item.avatarUrl,
        creatorUsername: item.creatorUsername,
        followers: item.followers,
        metricsFresh: item.metricFresh,
        metricsUpdatedAt: item.metricUpdatedAt,
        engagementRate: item.engagementRate,
        growthPercentage: item.growthPercentage,
        reach: item.reach,
        views: item.views,
        averageLikes: item.averageLikes,
        averageComments: item.averageComments,
        totalReach: item.totalReach,
        instagramConnected: item.instagramConnected,
        isVerified: item.isVerified,
        score: sort === "overall" && validOverallCohort && item.metricFresh ? item.score : null,
        rankingPosition: validOverallCohort && item.metricFresh ? item.rankingPosition : null,
        dataCompleteness: validOverallCohort && item.metricFresh ? item.dataCompleteness : null,
      };
    });
    const totalPages = Math.ceil(items.length / limit);
    const rankingMessage = sort === "overall" && !validOverallCohort
      ? items.length === 1
        ? "Provisional #1: this is the only eligible connected Creator visible. A comparative score will appear when another Creator has comparable data."
        : "Creators remain discoverable by follower count. Comparative overall scores are unavailable until at least two eligible Creators have comparable data."
      : eligibleCount === 1
        ? "Provisional #1 for this metric: only one eligible Creator currently has synchronized data."
        : eligibleCount === 0
          ? "This metric is unavailable for the current Creator results. Other discovery sorts remain available."
          : undefined;

    return NextResponse.json({
      creators: rankedItems,
      pagination: { page, limit, total: items.length, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
      sort, niche, search,
      pendingCount: Math.max(0, items.length - eligibleCount),
      rankingPending,
      rankingMessage,
    });
  } catch (error: unknown) {
    console.error("Rankings API error:", error);
    return NextResponse.json({ error: "Unable to load creator rankings. Please try again later." }, { status: 500 });
  }
}
