import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { normalizeManualInstagramUrl } from "@/lib/instagram/manual-profile";
import { manualInstagramUsername } from "@/lib/instagram/manual-profile";
import { randomUUID } from "node:crypto";

const UPDATEABLE_FIELDS = [
  "displayName",
  "bio",
  "niche",
  "location",
  "avatarUrl",
  "portfolioUrl",
  "instagramUrl",
  "youtubeUrl",
  "tiktokUrl",
];

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "CREATOR") {
      return NextResponse.json({ error: "Creator dashboard access only" }, { status: 403 });
    }

    const profile = await prisma.creatorProfile.findUnique({
      where: { userId: user.id },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        metrics: {
          orderBy: { recordedAt: "desc" },
          take: 1,
        },
      },
    });

    if (!profile) {
      return NextResponse.json({ error: "Creator profile not found" }, { status: 404 });
    }

    const latest = profile.metrics[0];
    return NextResponse.json({
      profile: {
        id: profile.id,
        username: profile.username,
        displayName: profile.displayName,
        name: profile.user.name,
        email: profile.user.email,
        bio: profile.bio,
        niche: profile.niche,
        location: profile.location,
        avatarUrl: profile.avatarUrl,
        portfolioUrl: profile.portfolioUrl,
        instagramUrl: profile.instagramUrl,
        youtubeUrl: profile.youtubeUrl,
        tiktokUrl: profile.tiktokUrl,
        followers: profile.followers,
        engagementRate: profile.engagementRate,
        averageLikes: profile.averageLikes,
        averageComments: profile.averageComments,
        totalReach: profile.totalReach,
        isVerified: profile.isVerified,
        growthPercentage:
          latest && latest.followers && profile.followers && latest.followers > 0
            ? ((profile.followers - latest.followers) / latest.followers) * 100
            : null,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt,
      },
    });
  } catch (error: unknown) {
    console.error("GET /api/creators/me error:", error);
    return NextResponse.json(
      { error: "Unable to load your creator profile." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "CREATOR") {
      return NextResponse.json({ error: "Creator dashboard access only" }, { status: 403 });
    }

    const body = await req.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    for (const field of UPDATEABLE_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(body, field)) {
        const value = (body as Record<string, unknown>)[field];
        if (value !== undefined && value !== null) {
          if (typeof value !== "string") {
            return NextResponse.json(
              { error: `Field "${field}" must be a string.` },
              { status: 400 }
            );
          }
          updates[field] = value.trim();
        }
      }
    }

    if (Object.prototype.hasOwnProperty.call(updates, "instagramUrl")) {
      const normalized = normalizeManualInstagramUrl(String(updates.instagramUrl));
      if (normalized === null) {
        return NextResponse.json(
          { error: "Enter a valid Instagram profile link or leave this field empty." },
          { status: 400 },
        );
      }
      updates.instagramUrl = normalized;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No updatable fields provided." }, { status: 400 });
    }

    // Protected fields are never writable through this endpoint.
    for (const protectedField of [
      "isVerified",
      "followers",
      "engagementRate",
      "averageLikes",
      "averageComments",
      "totalReach",
      "userId",
      "id",
    ]) {
      if (Object.prototype.hasOwnProperty.call(body, protectedField)) {
        return NextResponse.json(
          { error: `Field "${protectedField}" is read-only.` },
          { status: 400 }
        );
      }
    }

    const previousInstagram = manualInstagramUsername(user.creatorProfile?.instagramUrl);
    const nextInstagram = Object.prototype.hasOwnProperty.call(updates, "instagramUrl")
      ? manualInstagramUsername(String(updates.instagramUrl))
      : previousInstagram;
    const usernameChanged = previousInstagram?.toLowerCase() !== nextInstagram?.toLowerCase();
    let ownershipTablesAvailable = false;
    if (usernameChanged) {
      try {
        const rows = await prisma.$queryRaw<Array<{ available: boolean }>>`SELECT to_regclass('public."CreatorOwnershipVerification"') IS NOT NULL AS available`;
        ownershipTablesAvailable = Boolean(rows[0]?.available);
      } catch { /* Preserve profile editing when the optional verification migration is pending. */ }
    }
    const profile = await prisma.$transaction(async (tx) => {
      const updated = await tx.creatorProfile.update({ where: { userId: user.id }, data: updates });
      if (usernameChanged && ownershipTablesAvailable) {
        const affected = await tx.creatorOwnershipVerification.findMany({
          where: { userId: user.id, status: { in: ["VERIFIED", "CHALLENGE_ISSUED", "PENDING_REVIEW"] } }, select: { id: true },
        });
        await tx.creatorOwnershipVerification.updateMany({
          where: { userId: user.id, status: { in: ["VERIFIED", "CHALLENGE_ISSUED", "PENDING_REVIEW"] } },
          data: { status: "EXPIRED" },
        });
        if (affected.length) await tx.creatorVerificationEvent.createMany({
          data: affected.map(({ id }) => ({
            id: randomUUID(), verificationId: id, actorUserId: user.id,
            eventType: "INSTAGRAM_USERNAME_CHANGED_REVERIFICATION_REQUIRED",
          })),
        });
      }
      return updated;
    });

    return NextResponse.json({
      success: true,
      profile: {
        id: profile.id,
        username: profile.username,
        displayName: profile.displayName,
        bio: profile.bio,
        niche: profile.niche,
        location: profile.location,
        avatarUrl: profile.avatarUrl,
        portfolioUrl: profile.portfolioUrl,
        instagramUrl: profile.instagramUrl,
        youtubeUrl: profile.youtubeUrl,
        tiktokUrl: profile.tiktokUrl,
        updatedAt: profile.updatedAt,
      },
    });
  } catch (error: unknown) {
    console.error("PATCH /api/creators/me error:", error);
    return NextResponse.json(
      { error: "Unable to update your creator profile." },
      { status: 500 }
    );
  }
}
