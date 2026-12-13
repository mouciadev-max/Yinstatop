import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { hasSameOrigin } from "@/lib/auth/csrf";
import { prisma } from "@/lib/prisma";
import { manualInstagramUsername, parseManualInstagramEntry } from "@/lib/instagram/manual-profile";

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "CREATOR") return NextResponse.json({ error: "Creator access required" }, { status: 403 });

  const body = await request.json().catch(() => null) as { username?: unknown; followers?: unknown } | null;
  const parsed = parseManualInstagramEntry(body?.username, body?.followers);
  if (!parsed) return NextResponse.json({ error: "Enter a valid Instagram handle and a whole follower count of zero or more." }, { status: 400 });
  const { username, profileUrl, followers } = parsed;

  const creator = await prisma.creatorProfile.findUnique({ where: { userId: user.id }, select: { id: true, instagramUrl: true } });
  if (!creator) return NextResponse.json({ error: "Creator profile not found" }, { status: 404 });
  const connected = await prisma.socialAccount.findFirst({ where: { creatorId: creator.id, platform: "INSTAGRAM", status: { in: ["CONNECTED", "REAUTH_REQUIRED"] } }, select: { id: true } });
  if (connected) return NextResponse.json({ error: "Instagram is already connected. Disconnect it before changing the manual profile." }, { status: 409 });

  const previousUsername = manualInstagramUsername(creator.instagramUrl)?.toLowerCase() ?? null;
  const usernameChanged = previousUsername !== username;
  let ownershipTableAvailable = false;
  if (usernameChanged) {
    try {
      const rows = await prisma.$queryRaw<Array<{ available: boolean }>>`SELECT to_regclass('public."CreatorOwnershipVerification"') IS NOT NULL AS available`;
      ownershipTableAvailable = Boolean(rows[0]?.available);
    } catch { /* The manual profile remains usable if the optional ownership tables are absent. */ }
  }

  const observedAt = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.creatorProfile.update({ where: { id: creator.id }, data: { instagramUrl: profileUrl } });
    if (usernameChanged && ownershipTableAvailable) {
      await tx.creatorOwnershipVerification.updateMany({
        where: { userId: user.id, status: { in: ["VERIFIED", "CHALLENGE_ISSUED", "PENDING_REVIEW"] } },
        data: { status: "EXPIRED" },
      });
    }
    if (followers !== null) {
      await tx.creatorMetricSubmission.create({
        data: {
          id: randomUUID(), userId: user.id, creatorId: creator.id,
          instagramUsername: username, followers, sampleSize: 1, observedAt,
          provenance: "SELF_REPORTED", verificationStatus: "UNVERIFIED",
        },
      });
    }
  });

  return NextResponse.json({
    success: true,
    manualProfile: { username, profileUrl, followers, source: "SELF_REPORTED", label: "Self-reported — not verified by Instagram", observedAt },
  });
}
