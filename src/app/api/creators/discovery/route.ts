import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { manualInstagramUsername } from "@/lib/instagram/manual-profile";
import { VERIFIED_INSTAGRAM_METRIC_SOURCES } from "@/lib/ranking/eligibility";

const API_METRIC_SOURCES = [...VERIFIED_INSTAGRAM_METRIC_SOURCES];
const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 50;

function positiveInt(value: string | null, fallback: number, max: number) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, max) : fallback;
}

export async function GET(request: NextRequest) {
  const viewer = await getCurrentUser();
  if (!viewer) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (viewer.role !== "BRAND") return NextResponse.json({ error: "Brand access only" }, { status: 403 });

  try {
    const params = request.nextUrl.searchParams;
    const search = params.get("search")?.trim() ?? "";
    const niche = params.get("niche") ?? "All";
    const location = params.get("location")?.trim() ?? "";
    const page = positiveInt(params.get("page"), 1, 100000);
    const limit = positiveInt(params.get("limit"), DEFAULT_LIMIT, MAX_LIMIT);
    const sort = params.get("sort") === "name" ? "name" : "recent";
    const verifiedOnly = params.get("verifiedOnly") === "true";
    const minFollowers = params.get("minFollowers");
    const maxFollowers = params.get("maxFollowers");
    const minEngagement = params.get("minEngagement");

    const where: Prisma.CreatorProfileWhereInput = {
      user: { role: "CREATOR" },
      // Connected Instagram metrics/identity are discoverable only when the
      // Creator opted in. Public/manual profiles without a connected account
      // remain discoverable, but their metrics are never inferred.
      AND: [{ OR: [
        { socialAccounts: { none: { platform: "INSTAGRAM", status: "CONNECTED" } } },
        { socialAccounts: { some: { platform: "INSTAGRAM", status: "CONNECTED", shareInsightsWithBrands: true } } },
      ] }],
    };
    if (niche && niche !== "All") where.niche = niche;
    if (location) where.location = { contains: location, mode: "insensitive" };
    if (search) {
      where.OR = [
        { displayName: { contains: search, mode: "insensitive" } },
        { username: { contains: search, mode: "insensitive" } },
        { niche: { contains: search, mode: "insensitive" } },
        { location: { contains: search, mode: "insensitive" } },
        { instagramUrl: { contains: search, mode: "insensitive" } },
        { user: { name: { contains: search, mode: "insensitive" } } },
      ];
    }
    if (verifiedOnly) {
      where.socialAccounts = { some: { platform: "INSTAGRAM", status: "CONNECTED", shareInsightsWithBrands: true } };
    }

    const followerBounds: Prisma.IntFilter = {};
    const min = minFollowers ? Number(minFollowers) : undefined;
    const max = maxFollowers ? Number(maxFollowers) : undefined;
    if (minFollowers && (!Number.isInteger(min) || min! < 0)) return NextResponse.json({ error: "Minimum followers must be a non-negative integer." }, { status: 400 });
    if (maxFollowers && (!Number.isInteger(max) || max! < 0)) return NextResponse.json({ error: "Maximum followers must be a non-negative integer." }, { status: 400 });
    if (min !== undefined) followerBounds.gte = min;
    if (max !== undefined) followerBounds.lte = max;
    if (min !== undefined || max !== undefined) {
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        { metrics: { some: { followers: followerBounds, metricSource: { in: API_METRIC_SOURCES } } } },
        { socialAccounts: { some: { platform: "INSTAGRAM", status: "CONNECTED", shareInsightsWithBrands: true } } },
      ];
    }

    const engagement = minEngagement ? Number(minEngagement) : undefined;
    if (minEngagement && (!Number.isFinite(engagement) || engagement! < 0)) return NextResponse.json({ error: "Minimum engagement must be a non-negative number." }, { status: 400 });
    if (engagement !== undefined) {
      where.metrics = { some: { metricSource: { in: API_METRIC_SOURCES }, engagementRate: { gte: engagement }, creator: { socialAccounts: { some: { platform: "INSTAGRAM", status: "CONNECTED", shareInsightsWithBrands: true } } } } };
    }

    const orderBy: Prisma.CreatorProfileOrderByWithRelationInput[] = sort === "name"
      ? [{ displayName: "asc" }, { createdAt: "desc" }]
      : [{ createdAt: "desc" }];
    const [total, profiles] = await Promise.all([
      prisma.creatorProfile.count({ where }),
      prisma.creatorProfile.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          username: true,
          displayName: true,
          bio: true,
          niche: true,
          location: true,
          avatarUrl: true,
          instagramUrl: true,
          createdAt: true,
          user: { select: { name: true } },
          socialAccounts: {
            where: { platform: "INSTAGRAM", status: "CONNECTED" },
            select: { username: true, shareInsightsWithBrands: true },
            take: 1,
          },
          metrics: {
            where: { metricSource: { in: API_METRIC_SOURCES } },
            orderBy: { recordedAt: "desc" },
            take: 1,
            select: { followers: true, engagementRate: true, recordedAt: true },
          },
        },
      }),
    ]);

    const creators = profiles.map((profile) => {
      const account = profile.socialAccounts[0];
      const isInstagramVerified = Boolean(account);
      const canShareMetrics = Boolean(account?.shareInsightsWithBrands);
      const metric = canShareMetrics ? profile.metrics[0] : undefined;
      const instagramUsername = account?.username ?? manualInstagramUsername(profile.instagramUrl);
      return {
        id: profile.id,
        username: profile.username,
        instagramUsername,
        displayName: profile.displayName,
        name: profile.displayName ?? profile.user.name,
        niche: profile.niche ?? "Not specified",
        location: profile.location,
        profileImage: profile.avatarUrl,
        instagramUrl: profile.instagramUrl,
        instagramVerification: isInstagramVerified ? "verified_connected" : profile.instagramUrl ? "unverified_manual" : "not_added",
        isInstagramVerified,
        metricsShared: canShareMetrics,
        followers: metric?.followers ?? null,
        engagementRate: metric?.engagementRate ?? null,
        metricUpdatedAt: metric?.recordedAt ?? null,
      };
    });

    const totalPages = Math.ceil(total / limit);
    return NextResponse.json({
      creators,
      pagination: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
      search,
      niche,
      location,
      sort,
      verifiedOnly,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load creator discovery." }, { status: 500 });
  }
}
