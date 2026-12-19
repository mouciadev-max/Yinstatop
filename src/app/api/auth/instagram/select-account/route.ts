import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasSameOrigin } from "@/lib/auth/csrf";
import { hashState } from "@/lib/instagram/state";
import { syncInstagramAccount } from "@/lib/instagram/sync";
import { initialInstagramSyncOutcome } from "@/lib/instagram/initial-sync";
import { instagramConfig } from "@/lib/instagram/config";
import { PREVIEW_DATABASE_ERROR, verifyInstagramPreviewDatabase } from "@/lib/instagram/preview-database";

export const runtime = "nodejs";
export const maxDuration = 120;

class SelectionError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to continue Instagram setup." }, { status: 401 });
  if (user.role !== "CREATOR") return NextResponse.json({ error: "Creator account required" }, { status: 403 });
  if (!await verifyInstagramPreviewDatabase()) return NextResponse.json({ error: PREVIEW_DATABASE_ERROR }, { status: 503 });
  const jar = await cookies();
  const flowSecret = jar.get("instagram_oauth_selection")?.value;
  if (!flowSecret) return NextResponse.json({ error: "Instagram account selection expired. Restart Connect Instagram from Creator Settings." }, { status: 401 });
  const body = await request.json().catch(() => null) as { instagramAccountId?: unknown } | null;
  const instagramAccountId = typeof body?.instagramAccountId === "string" ? body.instagramAccountId : "";
  if (!instagramAccountId || instagramAccountId.length > 100) return NextResponse.json({ error: "Choose an authorized Instagram account." }, { status: 400 });

  const config = instagramConfig("meta_unified");
  if (!config.configured) return NextResponse.json({ error: "Instagram authorization is unavailable. Restart after configuration is restored." }, { status: 503 });
  const now = new Date();
  const flow = { flowId: hashState(flowSecret), boundUserId: user.id, selectedAt: null, expiresAt: { gt: now } };
  let socialAccountId: string;
  try {
    socialAccountId = await prisma.$transaction(async (tx) => {
      const pending = await tx.instagramOAuthPending.findFirst({ where: { ...flow, instagramAccountId } });
      if (!pending) throw new SelectionError(404, "That Instagram account is not part of this active authorization.");
      if (pending.authProvider !== "META_UNIFIED" || pending.configId !== config.configId || (pending.tokenExpiresAt && pending.tokenExpiresAt <= now)) {
        throw new SelectionError(409, "Instagram authorization expired or changed. Restart Connect Instagram.");
      }
      const creator = await tx.creatorProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
      if (!creator) throw new SelectionError(404, "Creator profile not found.");
      const existing = await tx.socialAccount.findUnique({ where: { instagramAccountId } });
      if (existing && existing.creatorId !== creator.id) throw new SelectionError(409, "This Instagram account is linked to another Creator.");

      // Delete the entire pending flow once. Concurrent selections of different assets cannot both win.
      const claimed = await tx.instagramOAuthPending.deleteMany({ where: flow });
      if (!claimed.count) throw new SelectionError(409, "This Instagram authorization has already been used.");
      const tokenFields = {
        username: pending.username, accountType: pending.accountType, profilePictureUrl: pending.profilePictureUrl,
        encryptedAccessToken: pending.encryptedAccessToken, tokenExpiresAt: pending.tokenExpiresAt,
        tokenIssuedAt: pending.tokenIssuedAt, grantedPermissions: pending.grantedPermissions,
        authProvider: pending.authProvider, tokenType: pending.tokenType, clientBusinessId: pending.clientBusinessId,
        metaSystemUserId: pending.metaSystemUserId, configId: pending.configId, status: "CONNECTED" as const,
        syncLockedAt: null,
      };
      let accountId: string;
      if (existing) {
        const updated = await tx.socialAccount.updateMany({
          where: { id: existing.id, creatorId: creator.id, OR: [{ syncLockedAt: null }, { syncLockedAt: { lt: new Date(now.getTime() - 30 * 60_000) } }] },
          data: tokenFields,
        });
        if (!updated.count) throw new SelectionError(409, "Wait for the current Instagram synchronization, then reconnect.");
        accountId = existing.id;
      } else {
        accountId = (await tx.socialAccount.create({ data: { ...tokenFields, creatorId: creator.id, instagramAccountId }, select: { id: true } })).id;
      }
      await tx.creatorProfile.update({ where: { id: creator.id }, data: {
        ...(pending.profilePictureUrl ? { avatarUrl: pending.profilePictureUrl } : {}),
        instagramUrl: `https://instagram.com/${pending.username}`,
      } });
      return accountId;
    });
  } catch (error) {
    if (error instanceof SelectionError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "This Instagram account or Creator already has a connection." }, { status: 409 });
    }
    return NextResponse.json({ error: "Instagram linking is temporarily unavailable. Try again." }, { status: 503 });
  }
  jar.delete("instagram_oauth_selection");
  let syncResult: Awaited<ReturnType<typeof syncInstagramAccount>>;
  try { syncResult = await syncInstagramAccount(socialAccountId, { deadlineMs: 75_000 }); }
  catch { syncResult = { ok: false, reason: "failed" }; }
  const outcome = initialInstagramSyncOutcome(syncResult);
  return NextResponse.json({ redirectUrl: `/dashboard/creator/settings?instagram=${outcome}`, connection: "connected", sync: syncResult });
}
