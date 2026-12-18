import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { decryptToken, encryptToken } from "./encryption";
import { getAccountInsights, getAllMedia, getMediaInsights, getProfile, InstagramApiError, type InstagramInsight } from "./client";
import { refreshLongLivedToken } from "./tokens";
import { providerFromDatabase } from "./config";
import { tokenRenewalAction } from "./token-lifecycle";
import { recalculateCreatorRankings } from "@/lib/ranking/service";
import { onlyAvailableMetricUpdates } from "./partial-sync";
import { readInsightMetric } from "./metrics";

export async function syncInstagramAccount(socialAccountId: string, options: { recalculateRankings?: boolean; deadlineMs?: number } = {}) {
  const now = new Date();
  const lock = await prisma.socialAccount.updateMany({ where: { id: socialAccountId, status: "CONNECTED", OR: [{ syncLockedAt: null }, { syncLockedAt: { lt: new Date(now.getTime() - 30 * 60_000) } }] }, data: { syncLockedAt: now } });
  if (!lock.count) return { ok: false, reason: "busy" as const };
  const lease = { id: socialAccountId, status: "CONNECTED" as const, syncLockedAt: now };
  const started = Date.now();
  const configuredDeadlineMs = Number(process.env.INSTAGRAM_SYNC_DEADLINE_MS);
  const syncDeadlineMs = Number.isInteger(configuredDeadlineMs) && configuredDeadlineMs >= 15_000 && configuredDeadlineMs <= 110_000 ? configuredDeadlineMs : 100_000;
  const deadlineAtMs = started + Math.min(syncDeadlineMs, options.deadlineMs ?? syncDeadlineMs);
  let logId: string | undefined;
  let outcome = "SUCCESS"; let errorCategory: string | null = null;
  let stage = "token_decrypt";
  try {
    const account = await prisma.socialAccount.findUnique({ where: lease });
    if (!account) throw new InstagramApiError("CANCELLED", "Instagram connection changed");
    logId = (await prisma.socialSyncLog.create({ data: { socialAccountId, status: "RUNNING" } })).id;
    const authProvider = providerFromDatabase(account.authProvider);
    let token = decryptToken(account.encryptedAccessToken);
    const renewal = tokenRenewalAction({
      provider: authProvider,
      tokenType: account.tokenType,
      expiresAt: account.tokenExpiresAt,
      issuedAt: account.tokenIssuedAt,
      now: Date.now(),
    });
    if (renewal === "reconnect") throw new InstagramApiError("TOKEN_INVALID", "This Instagram token cannot be renewed through the configured flow; reconnect required");
    if (renewal === "refresh_instagram_user") {
        const refreshed = await refreshLongLivedToken(token);
        token = refreshed.accessToken;
        const tokenIssuedAt = new Date();
        const saved = await prisma.socialAccount.updateMany({ where: lease, data: { encryptedAccessToken: encryptToken(token), tokenExpiresAt: refreshed.expiresIn ? new Date(tokenIssuedAt.getTime() + refreshed.expiresIn * 1000) : account.tokenExpiresAt, tokenIssuedAt } });
        if (!saved.count) throw new InstagramApiError("CANCELLED", "Instagram connection changed during refresh");
    }
    stage = "profile";
    const profile = await getProfile(token, account.instagramAccountId, authProvider, deadlineAtMs);
    if (profile.id !== account.instagramAccountId) throw new InstagramApiError("TOKEN_INVALID", "Instagram profile does not match the authorized account");
    stage = "media_list";
    const media = await getAllMedia(token, 30, account.instagramAccountId, authProvider, deadlineAtMs);
    let accountMetrics: InstagramInsight[] = [];
    let insightsRateLimited = false;
    stage = "account_insights";
    try { accountMetrics = (await getAccountInsights(token, profile.id, authProvider, deadlineAtMs)).data ?? []; }
    catch (error) {
      if (error instanceof InstagramApiError && ["TOKEN_INVALID", "PERMISSION_DENIED"].includes(error.category)) throw error;
      insightsRateLimited = error instanceof InstagramApiError && error.category === "RATE_LIMITED";
      outcome = "PARTIAL"; errorCategory = error instanceof InstagramApiError ? error.category : "INSIGHTS_UNAVAILABLE"; stageDiagnostic("account_insights", error);
    }

    const likes: number[] = []; const comments: number[] = []; const engagementSamples: number[] = [];
    const mediaWrites: Prisma.MediaInsightUpsertArgs[] = [];
    for (const item of media) {
      const knownLikes = typeof item.like_count === "number" ? item.like_count : null;
      const knownComments = typeof item.comments_count === "number" ? item.comments_count : null;
      if (knownLikes !== null) likes.push(knownLikes);
      if (knownComments !== null) comments.push(knownComments);
      if (knownLikes !== null && knownComments !== null) engagementSamples.push(knownLikes + knownComments);
      let mi: InstagramInsight[] = [];
      stage = "media_insights";
      // Request Insights for the media object itself, including the parent ID
      // of carousel albums. Carousel children do not have their own Insights.
      if (insightsRateLimited) {
        outcome = "PARTIAL"; errorCategory ??= "RATE_LIMITED";
      } else if (Date.now() >= deadlineAtMs) {
        outcome = "PARTIAL"; errorCategory ??= "SYNC_DEADLINE";
      } else {
        try { mi = (await getMediaInsights(token, item.id, authProvider, deadlineAtMs)).data ?? []; }
        catch (error) {
          if (error instanceof InstagramApiError && error.category === "TOKEN_INVALID") throw error;
          insightsRateLimited = error instanceof InstagramApiError && error.category === "RATE_LIMITED";
          outcome = "PARTIAL"; errorCategory ??= error instanceof InstagramApiError ? error.category : "MEDIA_INSIGHTS_UNAVAILABLE"; stageDiagnostic("media_insights", error);
        }
      }
      const reach = readInsightMetric(mi, "reach"); const views = readInsightMetric(mi, "views"); const saves = readInsightMetric(mi, "saved"); const shares = readInsightMetric(mi, "shares");
      const interactions = readInsightMetric(mi, "total_interactions");
      const mediaValues = { likes: knownLikes, comments: knownComments, shares, saves, reach, views, totalInteractions: interactions, engagementRate: typeof profile.followers_count === "number" && Number.isFinite(profile.followers_count) && profile.followers_count > 0 && interactions !== null ? interactions / profile.followers_count * 100 : null };
      stage = "persist_media_insights";
      mediaWrites.push({ where: { instagramMediaId: item.id, creatorId: account.creatorId }, create: { creatorId: account.creatorId, instagramMediaId: item.id, mediaType: item.media_type ?? null, caption: item.caption ?? null, permalink: item.permalink ?? null, publishedAt: item.timestamp ? new Date(item.timestamp) : null, ...mediaValues, lastSyncedAt: now }, update: { ...(item.media_type ? { mediaType: item.media_type } : {}), ...(item.caption !== undefined ? { caption: item.caption } : {}), ...(item.permalink !== undefined ? { permalink: item.permalink } : {}), ...(item.timestamp ? { publishedAt: new Date(item.timestamp) } : {}), ...onlyAvailableMetricUpdates(mediaValues), lastSyncedAt: now } });
    }
    stage = "persist_creator_data";
    const followers = typeof profile.followers_count === "number" ? profile.followers_count : null;
    const engagementRate = followers && engagementSamples.length ? engagementSamples.reduce((a,b)=>a+b,0) / engagementSamples.length / followers * 100 : null;
    const totalReach = readInsightMetric(accountMetrics, "reach"); const totalViews = readInsightMetric(accountMetrics, "views");
    await prisma.$transaction(async (tx) => {
      // Acquire the connection row before writing its data. Disconnect and deauthorization use the same lock order.
      const current = await tx.socialAccount.updateMany({ where: lease, data: { username: profile.username, accountType: profile.account_type ?? account.accountType, profilePictureUrl: profile.profile_picture_url } });
      if (!current.count) throw new InstagramApiError("CANCELLED", "Instagram connection changed before synchronization could be saved");
      for (const write of mediaWrites) await tx.mediaInsight.upsert(write);
      await tx.creatorProfile.update({ where: { id: account.creatorId }, data: { ...(followers !== null ? { followers } : {}), ...(profile.profile_picture_url ? { avatarUrl: profile.profile_picture_url } : {}), ...(profile.username ? { instagramUrl: `https://instagram.com/${profile.username}` } : {}), ...(engagementRate !== null ? { engagementRate } : {}), ...(likes.length ? { averageLikes: Math.round(likes.reduce((a,b)=>a+b,0) / likes.length) } : {}), ...(comments.length ? { averageComments: Math.round(comments.reduce((a,b)=>a+b,0) / comments.length) } : {}), ...(totalReach !== null ? { totalReach } : {}) } });
      const utcDayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
      const previous = await tx.creatorMetricSnapshot.findFirst({ where: { creatorId: account.creatorId, metricSource: { in: ["instagram_login", "meta_unified"] }, recordedAt: { gte: utcDayStart, lt: new Date(utcDayStart.getTime() + 86_400_000) } }, orderBy: { recordedAt: "desc" } });
      const snapshotData = { followers, engagementRate, averageLikes: likes.length ? Math.round(likes.reduce((a,b)=>a+b,0) / likes.length) : null, averageComments: comments.length ? Math.round(comments.reduce((a,b)=>a+b,0) / comments.length) : null, totalReach, following: profile.follows_count ?? null, mediaCount: profile.media_count ?? null, reach: totalReach, views: totalViews, likes: likes.length ? likes.reduce((a,b)=>a+b,0) : null, comments: comments.length ? comments.reduce((a,b)=>a+b,0) : null, shares: readInsightMetric(accountMetrics, "shares"), saves: readInsightMetric(accountMetrics, "saves"), totalInteractions: readInsightMetric(accountMetrics, "total_interactions"), metricSource: authProvider, syncedAt: now };
      let snapshotId = previous?.id ?? null;
      if (followers !== null && !previous) snapshotId = (await tx.creatorMetricSnapshot.create({ data: { creatorId: account.creatorId, ...snapshotData }, select: { id: true } })).id;
      else if (followers !== null && previous) await tx.creatorMetricSnapshot.update({ where: { id: previous.id }, data: onlyAvailableMetricUpdates({ ...snapshotData, syncedAt: outcome === "SUCCESS" ? now : undefined }) });
      if (snapshotId) {
          const tables = await tx.$queryRaw<Array<{ available: boolean }>>`SELECT to_regclass('public."CreatorMetricVerification"') IS NOT NULL AS available`;
          if (tables[0]?.available) await tx.creatorMetricVerification.upsert({
            where: { snapshotId },
            create: { id: randomUUID(), snapshotId, provenance: "META_API", verificationStatus: "VERIFIED", verifiedAt: now },
            update: { provenance: "META_API", verificationStatus: "VERIFIED", verifiedAt: now },
          });
      }
    }, { timeout: 15_000 });
    if (options.recalculateRankings !== false) {
      try { await recalculateCreatorRankings(); }
      catch (error) { outcome = "PARTIAL"; errorCategory ??= "RANKING_UPDATE_FAILED"; stageDiagnostic("ranking_update", error); }
    }
    if (outcome === "SUCCESS") await prisma.socialAccount.updateMany({ where: lease, data: { lastSuccessfulSyncAt: new Date() } });
    return { ok: true, reason: outcome.toLowerCase() as "success" | "partial", mediaCount: media.length };
  } catch (error) {
    errorCategory = error instanceof InstagramApiError ? error.category : "SYNC_FAILED";
    outcome = errorCategory === "TOKEN_INVALID" || errorCategory === "PERMISSION_DENIED" ? "REAUTH_REQUIRED" : "FAILED";
    stageDiagnostic(stage, error);
    if (outcome === "REAUTH_REQUIRED") await prisma.socialAccount.updateMany({ where: lease, data: { status: "REAUTH_REQUIRED" } });
    return { ok: false, reason: outcome.toLowerCase() as "failed" | "reauth_required" };
  } finally {
    if (logId) await prisma.socialSyncLog.update({ where: { id: logId }, data: { status: outcome, durationMs: Date.now() - started, finishedAt: new Date(), errorCategory, diagnostic: errorCategory ? JSON.stringify({ stage, category: errorCategory }) : null } }).catch(() => undefined);
    await prisma.socialAccount.updateMany({ where: { id: socialAccountId, syncLockedAt: now }, data: { syncLockedAt: null } }).catch(() => undefined);
  }
}

function stageDiagnostic(stage: string, error: unknown) {
  const name = error instanceof Error ? error.name : "UnknownError";
  const meta = error instanceof InstagramApiError ? { category: error.category, metaCode: error.metaCode, metaSubcode: error.metaSubcode, metaType: error.metaType } : undefined;
  // Never log exception messages: upstream messages and arbitrary DB errors can contain request details.
  console.warn("[instagram-sync]", JSON.stringify({ stage, errorName: name, ...meta }));
}
