import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasSameOrigin } from "@/lib/auth/csrf";
import { hashState } from "@/lib/instagram/state";
import { syncInstagramAccount } from "@/lib/instagram/sync";
import { initialInstagramSyncOutcome } from "@/lib/instagram/initial-sync";
import { canCompleteInstagramFlow } from "@/lib/instagram/authorization";

export const runtime = "nodejs";
export const maxDuration = 120;
export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  const jar = await cookies();
  const flowSecret = jar.get("instagram_oauth_selection")?.value;
  if (!flowSecret) return NextResponse.json({ error: "Instagram account selection expired. Restart Connect Instagram from Creator Settings." }, { status: 401 });
  const body = await request.json().catch(() => null) as { instagramAccountId?: unknown } | null;
  const instagramAccountId = typeof body?.instagramAccountId === "string" ? body.instagramAccountId : "";
  if (!instagramAccountId || instagramAccountId.length > 100) return NextResponse.json({ error: "Choose an authorized Instagram account." }, { status: 400 });

  const now = new Date();
  const found = await prisma.instagramOAuthPending.findFirst({ where: { flowId: hashState(flowSecret), instagramAccountId, selectedAt: null, expiresAt: { gt: now } } });
  if (!found) return NextResponse.json({ error: "That Instagram account is not part of this active authorization." }, { status: 404 });
  const sessionUser = await getCurrentUser();
  const boundUserId = found.boundUserId;
  if (!sessionUser || !boundUserId || !canCompleteInstagramFlow({ role: sessionUser.role, userId: sessionUser.id, boundUserId })) {
    return NextResponse.json({ error: "Sign in as the Creator who started this Instagram connection, then restart the connection." }, { status: 403 });
  }
  const claimed = await prisma.instagramOAuthPending.updateMany({ where: { id: found.id, flowId: hashState(flowSecret), selectedAt: null, expiresAt: { gt: now }, boundUserId }, data: { selectedAt: now } });
  if (claimed.count !== 1) return NextResponse.json({ error: "This Instagram account selection has already been used. Restart Connect Instagram from Creator Settings." }, { status: 409 });
  const pending = await prisma.instagramOAuthPending.findUnique({ where: { id: found.id } });
  if (!pending) return NextResponse.json({ error: "Instagram account selection expired." }, { status: 401 });

  const existing = await prisma.socialAccount.findUnique({ where: { instagramAccountId }, include: { creator: { include: { user: true } } } });
  {
    const creator = await prisma.creatorProfile.findUnique({ where: { userId: boundUserId }, select: { id: true, followers: true, avatarUrl: true } });
    if (!creator) return NextResponse.json({ error: "Creator profile not found." }, { status: 404 });
    if (existing && existing.creatorId !== creator.id) return NextResponse.json({ error: "This Instagram account is linked to another Creator." }, { status: 409 });
    const tokenFields = {
      username: pending.username,
      accountType: pending.accountType,
      profilePictureUrl: pending.profilePictureUrl,
      encryptedAccessToken: pending.encryptedAccessToken,
      tokenExpiresAt: pending.tokenExpiresAt,
      tokenIssuedAt: pending.tokenIssuedAt,
      grantedPermissions: pending.grantedPermissions,
      authProvider: pending.authProvider,
      tokenType: pending.tokenType,
      clientBusinessId: pending.clientBusinessId,
      metaSystemUserId: pending.metaSystemUserId,
      configId: pending.configId,
      status: "CONNECTED" as const,
    };
    let socialAccountId: string;
    try {
      const saved = existing
        ? await prisma.socialAccount.update({ where: { id: existing.id }, data: tokenFields, select: { id: true } })
        : await prisma.socialAccount.create({ data: { ...tokenFields, creatorId: creator.id, instagramAccountId }, select: { id: true } });
      socialAccountId = saved.id;
    } catch {
      return NextResponse.json({ error: "This Creator already has an Instagram account connected." }, { status: 409 });
    }
    await prisma.creatorProfile.update({ where: { id: creator.id }, data: {
      ...(pending.profilePictureUrl ? { avatarUrl: pending.profilePictureUrl } : {}),
      instagramUrl: `https://instagram.com/${pending.username}`,
    } });
    await prisma.instagramOAuthPending.deleteMany({ where: { flowId: hashState(flowSecret) } });
    jar.delete("instagram_oauth_selection");
    let syncResult: Awaited<ReturnType<typeof syncInstagramAccount>>;
    try {
      syncResult = await syncInstagramAccount(socialAccountId);
    } catch {
      // Account linking has committed; a sync failure must not roll it back or report authorization failure.
      syncResult = { ok: false, reason: "failed" };
    }
    const outcome = initialInstagramSyncOutcome(syncResult);
    return NextResponse.json({
      redirectUrl: `/dashboard/creator/settings?instagram=${outcome}`,
      connection: "connected",
      sync: syncResult,
    });
  }
}
