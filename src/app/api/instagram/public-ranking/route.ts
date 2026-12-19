import { NextRequest, NextResponse } from "next/server";
import { hasSameOrigin } from "@/lib/auth/csrf";
import { getCurrentUser } from "@/lib/auth/session";
import { effectiveInstagramStatus } from "@/lib/instagram/status";
import { prisma } from "@/lib/prisma";
import { PREVIEW_DATABASE_ERROR, verifyInstagramPreviewDatabase } from "@/lib/instagram/preview-database";

export async function PATCH(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "CREATOR") return NextResponse.json({ error: "Creator access required" }, { status: 403 });
  if (!await verifyInstagramPreviewDatabase()) return NextResponse.json({ error: PREVIEW_DATABASE_ERROR }, { status: 503 });
  const body = await request.json().catch(() => null);
  const enabled = body?.enabled;
  if (typeof enabled !== "boolean") return NextResponse.json({ error: "Choose whether to share your public ranking." }, { status: 400 });

  try {
    const owner = { platform: "INSTAGRAM", creator: { userId: user.id } };
    if (!enabled) {
      await prisma.instagramPublicRankingConsent.deleteMany({ where: { socialAccount: owner } });
    } else {
      const account = await prisma.socialAccount.findFirst({
        where: owner,
        select: { id: true, instagramAccountId: true, status: true, tokenExpiresAt: true },
      });
      if (!account || effectiveInstagramStatus(account.status, account.tokenExpiresAt) !== "CONNECTED") {
        return NextResponse.json({ error: "Connect Instagram before sharing your public ranking." }, { status: 409 });
      }
      await prisma.instagramPublicRankingConsent.upsert({
        where: { socialAccountId: account.id },
        create: { socialAccountId: account.id, instagramAccountId: account.instagramAccountId },
        update: { instagramAccountId: account.instagramAccountId, grantedAt: new Date() },
      });
    }
    return NextResponse.json({ enabled });
  } catch {
    return NextResponse.json({ error: "Public ranking settings are temporarily unavailable." }, { status: 503 });
  }
}
