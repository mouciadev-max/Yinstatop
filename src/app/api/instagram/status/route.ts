import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { instagramConfig } from "@/lib/instagram/config";
import { effectiveInstagramStatus } from "@/lib/instagram/status";
import { manualInstagramUsername } from "@/lib/instagram/manual-profile";
import { PREVIEW_DATABASE_ERROR, verifyInstagramPreviewDatabase } from "@/lib/instagram/preview-database";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "CREATOR") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!await verifyInstagramPreviewDatabase()) return NextResponse.json({ error: PREVIEW_DATABASE_ERROR }, { status: 503 });

  const creator = await prisma.creatorProfile.findUnique({
    where: { userId: user.id },
    select: { id: true, instagramUrl: true },
  });
  if (!creator) return NextResponse.json({ error: "Creator profile not found" }, { status: 404 });

  const account = await prisma.socialAccount.findFirst({
    where: { creatorId: creator.id, platform: "INSTAGRAM" },
    select: {
      id: true,
      instagramAccountId: true,
      username: true,
      accountType: true,
      profilePictureUrl: true,
      status: true,
      tokenExpiresAt: true,
      lastSuccessfulSyncAt: true,
      shareInsightsWithBrands: true,
    },
  });
  const manualUsername = manualInstagramUsername(creator.instagramUrl);
  const manualSubmission = manualUsername ? await prisma.creatorMetricSubmission.findFirst({
    where: { creatorId: creator.id, instagramUsername: manualUsername, provenance: "SELF_REPORTED" },
    orderBy: { createdAt: "desc" },
    select: { followers: true, observedAt: true, verificationStatus: true },
  }) : null;
  const manualProfile = manualUsername ? {
    username: manualUsername,
    profileUrl: creator.instagramUrl,
    followers: manualSubmission?.followers ?? null,
    observedAt: manualSubmission?.observedAt ?? null,
    verificationStatus: manualSubmission?.verificationStatus ?? "UNVERIFIED",
    source: "SELF_REPORTED" as const,
  } : null;
  const { configured, configurationIssues, stablePreviewOrigin, stablePreviewCallback } = instagramConfig();
  const deployment = { commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null, stablePreviewOrigin, stablePreviewCallback, databaseVerified: true };
  if (!account) return NextResponse.json({ configured, configurationIssues, deployment, account: null, manualProfile }, { headers: { "Cache-Control": "private, no-store" } });

  const status = effectiveInstagramStatus(account.status, account.tokenExpiresAt);
  if (status !== account.status) {
    await prisma.socialAccount.updateMany({
      where: { id: account.id, status: "CONNECTED", tokenExpiresAt: { lte: new Date() } },
      data: { status: "REAUTH_REQUIRED" },
    });
  }

  const { instagramAccountId, ...accountView } = account;
  const [latestSync, lastSuccessful, latestSnapshot, publicRankingEnabled] = await Promise.all([
    prisma.socialSyncLog.findFirst({
      where: { socialAccountId: account.id },
      orderBy: { startedAt: "desc" },
      select: { status: true, startedAt: true, finishedAt: true, errorCategory: true },
    }),
    prisma.socialSyncLog.findFirst({
      where: { socialAccountId: account.id, status: "SUCCESS" },
      orderBy: { finishedAt: "desc" },
      select: { finishedAt: true },
    }),
    prisma.creatorMetricSnapshot.findFirst({
      where: { creatorId: creator.id, metricSource: { in: ["instagram_login", "meta_unified"] } },
      orderBy: { recordedAt: "desc" },
      select: { followers: true, following: true, mediaCount: true, reach: true, views: true, likes: true, comments: true, shares: true, saves: true, totalInteractions: true, syncedAt: true },
    }),
    prisma.instagramPublicRankingConsent.findFirst({
      where: { socialAccountId: account.id, instagramAccountId },
      select: { socialAccountId: true },
    }).then(Boolean).catch(() => null),
  ]);

  return NextResponse.json({
    configured,
    configurationIssues,
    deployment,
    account: {
      ...accountView,
      status,
      publicRankingEnabled,
      lastSuccessfulSyncAt: lastSuccessful?.finishedAt ?? account.lastSuccessfulSyncAt,
      lastSyncStatus: latestSync?.status ?? null,
      lastSyncAt: latestSync?.finishedAt ?? latestSync?.startedAt ?? null,
      lastSyncErrorCategory: latestSync?.errorCategory ?? null,
      metrics: latestSnapshot,
      metricsFresh: Boolean(
        latestSync?.status === "SUCCESS" &&
        status === "CONNECTED" && latestSnapshot?.syncedAt &&
        Date.now() >= latestSnapshot.syncedAt.getTime() &&
        Date.now() - latestSnapshot.syncedAt.getTime() <= 7 * 86_400_000,
      ),
    },
    manualProfile,
  });
}
