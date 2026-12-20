import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const UPDATEABLE_FIELDS = [
  "displayName",
  "bio",
  "niche",
  "location",
  "avatarUrl",
  "portfolioUrl",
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

    if (Object.prototype.hasOwnProperty.call(body, "instagramUrl")) {
      return NextResponse.json({ error: "Instagram profile is managed through the official connection." }, { status: 400 });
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

    const profile = await prisma.creatorProfile.update({ where: { userId: user.id }, data: updates });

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
