import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { manualInstagramUsername } from "@/lib/instagram/manual-profile";

const API_METRIC_SOURCES = ["instagram_login", "meta_unified"];

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ username: string }> },
) {
  try {
    const { username: key } = await params;
    const viewer = await getCurrentUser();
    if (!viewer) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
    }
    const profile = await prisma.creatorProfile.findFirst({
      where: { OR: [{ username: key }, { id: key }] },
      include: {
        user: { select: { id: true, name: true, role: true } },
        metrics: {
          where: { metricSource: { in: API_METRIC_SOURCES } },
          orderBy: { recordedAt: "desc" },
          take: 2,
        },
        socialAccounts: {
          where: { platform: "INSTAGRAM", status: "CONNECTED" },
          select: { username: true, shareInsightsWithBrands: true },
          take: 1,
        },
      },
    });

    if (!profile || profile.user.role !== "CREATOR") {
      return NextResponse.json({ error: "Creator profile not found" }, { status: 404 });
    }

    const account = profile.socialAccounts[0];
    const isOwner = viewer.id === profile.userId && viewer.role === "CREATOR";
    if (!isOwner && viewer.role !== "BRAND") {
      return NextResponse.json({ error: "Creator profile not found" }, { status: 404, headers: { "Cache-Control": "private, no-store" } });
    }
    if (viewer.role === "BRAND" && account && !account.shareInsightsWithBrands) {
      return NextResponse.json({ error: "Creator profile not found" }, { status: 404, headers: { "Cache-Control": "private, no-store" } });
    }
    const isInstagramVerified = Boolean(account);
    const shareInsights = Boolean(account?.shareInsightsWithBrands);
    const canViewMetrics = isInstagramVerified && (shareInsights || viewer?.id === profile.userId);
    const sorted = profile.metrics.slice().sort((a, b) => b.recordedAt.getTime() - a.recordedAt.getTime());
    const latest = sorted[0];
    const previous = sorted[1];
    const growth = canViewMetrics && latest?.followers != null && previous?.followers != null && previous.followers > 0
      ? ((latest.followers - previous.followers) / previous.followers) * 100
      : null;

    return NextResponse.json({
      profile: {
        username: profile.username,
        instagramUsername: account?.username ?? manualInstagramUsername(profile.instagramUrl),
        displayName: profile.displayName,
        name: profile.user.name,
        bio: profile.bio,
        niche: profile.niche,
        location: profile.location,
        avatarUrl: profile.avatarUrl,
        instagramUrl: profile.instagramUrl,
        youtubeUrl: profile.youtubeUrl,
        tiktokUrl: profile.tiktokUrl,
        followers: canViewMetrics ? latest?.followers ?? null : null,
        engagementRate: canViewMetrics ? latest?.engagementRate ?? null : null,
        averageLikes: canViewMetrics ? latest?.averageLikes ?? null : null,
        averageComments: canViewMetrics ? latest?.averageComments ?? null : null,
        totalReach: canViewMetrics ? latest?.totalReach ?? latest?.reach ?? null : null,
        isVerified: profile.isVerified,
        isInstagramVerified,
        instagramVerification: isInstagramVerified ? "verified_connected" : profile.instagramUrl ? "unverified_manual" : "not_added",
        metricsShared: shareInsights,
        growthPercentage: growth,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt,
      },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load creator profile." }, { status: 500 });
  }
}
