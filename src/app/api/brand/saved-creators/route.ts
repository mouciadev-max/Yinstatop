import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { manualInstagramUsername } from "@/lib/instagram/manual-profile";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "BRAND") {
      return NextResponse.json({ error: "Brand access only" }, { status: 403 });
    }

    const brandProfile = await prisma.brandProfile.findUnique({
      where: { userId: user.id },
    });

    if (!brandProfile) {
      return NextResponse.json({ error: "Brand profile not found" }, { status: 404 });
    }

    const savedCreators = await prisma.savedCreator.findMany({
      where: { brandId: brandProfile.id },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            displayName: true,
            user: { select: { name: true } },
            avatarUrl: true,
            niche: true,
            instagramUrl: true,
            isVerified: true,
            socialAccounts: { where: { platform: "INSTAGRAM", status: "CONNECTED" }, select: { username: true, shareInsightsWithBrands: true }, take: 1 },
            metrics: { where: { metricSource: { in: ["instagram_login", "meta_unified"] } }, orderBy: { recordedAt: "desc" }, take: 1, select: { followers: true, engagementRate: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      savedCreators: savedCreators.map((sc) => ({
        id: sc.id,
        creatorId: sc.creatorId,
        creatorUsername: sc.creator.socialAccounts[0]?.username ?? manualInstagramUsername(sc.creator.instagramUrl),
        creatorDisplayName: sc.creator.displayName,
        creatorName: sc.creator.user.name,
        creatorAvatar: sc.creator.avatarUrl,
        creatorNiche: sc.creator.niche,
        creatorFollowers: sc.creator.socialAccounts[0]?.shareInsightsWithBrands ? sc.creator.metrics[0]?.followers ?? null : null,
        creatorEngagementRate: sc.creator.socialAccounts[0]?.shareInsightsWithBrands ? sc.creator.metrics[0]?.engagementRate ?? null : null,
        creatorIsVerified: sc.creator.isVerified,
        creatorInstagramVerified: Boolean(sc.creator.socialAccounts[0]),
        savedAt: sc.createdAt,
      })),
    });
  } catch (error: unknown) {
    console.error("Saved creators API error:", error);
    return NextResponse.json(
      { error: "Unable to load saved creators." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "BRAND") {
      return NextResponse.json({ error: "Brand access only" }, { status: 403 });
    }

    const brandProfile = await prisma.brandProfile.findUnique({
      where: { userId: user.id },
    });

    if (!brandProfile) {
      return NextResponse.json({ error: "Brand profile not found" }, { status: 404 });
    }

    const body = await req.json();
    const { creatorId } = body;

    if (!creatorId) {
      return NextResponse.json({ error: "Creator ID is required" }, { status: 400 });
    }

    const savedCreator = await prisma.savedCreator.create({
      data: {
        brandId: brandProfile.id,
        creatorId,
      },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            displayName: true,
            user: { select: { name: true } },
            avatarUrl: true,
            niche: true,
            instagramUrl: true,
            socialAccounts: { where: { platform: "INSTAGRAM", status: "CONNECTED" }, select: { username: true, shareInsightsWithBrands: true }, take: 1 },
            metrics: { where: { metricSource: { in: ["instagram_login", "meta_unified"] } }, orderBy: { recordedAt: "desc" }, take: 1, select: { followers: true, engagementRate: true } },
            isVerified: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      savedCreator: {
        id: savedCreator.id,
        creatorId: savedCreator.creatorId,
        creatorUsername: savedCreator.creator.socialAccounts[0]?.username ?? manualInstagramUsername(savedCreator.creator.instagramUrl),
        creatorDisplayName: savedCreator.creator.displayName,
        creatorName: savedCreator.creator.user.name,
        creatorAvatar: savedCreator.creator.avatarUrl,
        creatorNiche: savedCreator.creator.niche,
        creatorFollowers: savedCreator.creator.socialAccounts[0]?.shareInsightsWithBrands ? savedCreator.creator.metrics[0]?.followers ?? null : null,
        creatorEngagementRate: savedCreator.creator.socialAccounts[0]?.shareInsightsWithBrands ? savedCreator.creator.metrics[0]?.engagementRate ?? null : null,
        creatorIsVerified: savedCreator.creator.isVerified,
        creatorInstagramVerified: Boolean(savedCreator.creator.socialAccounts[0]),
        savedAt: savedCreator.createdAt,
      },
    });
  } catch (error: unknown) {
    console.error("Save creator error:", error);
    return NextResponse.json(
      { error: "Unable to save creator." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "BRAND") {
      return NextResponse.json({ error: "Brand access only" }, { status: 403 });
    }

    const brandProfile = await prisma.brandProfile.findUnique({
      where: { userId: user.id },
    });

    if (!brandProfile) {
      return NextResponse.json({ error: "Brand profile not found" }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const creatorId = searchParams.get("creatorId");

    if (!creatorId) {
      return NextResponse.json({ error: "Creator ID is required" }, { status: 400 });
    }

    await prisma.savedCreator.delete({
      where: { brandId_creatorId: { brandId: brandProfile.id, creatorId } },
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Unsave creator error:", error);
    return NextResponse.json(
      { error: "Unable to unsave creator." },
      { status: 500 }
    );
  }
}
