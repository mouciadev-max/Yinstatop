import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { manualInstagramUsername } from "@/lib/instagram/manual-profile";

export async function GET(req: NextRequest) {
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
    const status = searchParams.get("status");
    const page = Number(searchParams.get("page")) || 1;
    const limit = Math.min(Number(searchParams.get("limit")) || 10, 50);

    const where: Record<string, unknown> = { brandId: brandProfile.id };
    if (status && status !== "all") {
      where.status = status;
    }

    const [total, applications] = await prisma.$transaction([
      prisma.campaignApplication.count({ where }),
      prisma.campaignApplication.findMany({
        where,
        include: {
          campaign: { select: { id: true, title: true, status: true } },
          creator: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true,
              niche: true,
              instagramUrl: true,
              socialAccounts: { where: { platform: "INSTAGRAM", status: "CONNECTED" }, select: { username: true, shareInsightsWithBrands: true }, take: 1 },
              metrics: { where: { metricSource: { in: ["instagram_login", "meta_unified"] } }, orderBy: { recordedAt: "desc" }, take: 1, select: { followers: true, engagementRate: true } },
              isVerified: true,
            },
          },
        },
        orderBy: { appliedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      applications: applications.map((a) => ({
        id: a.id,
        campaignId: a.campaignId,
        campaignTitle: a.campaign.title,
        campaignStatus: a.campaign.status,
        creatorId: a.creatorId,
        creatorUsername: a.creator.socialAccounts[0]?.username ?? manualInstagramUsername(a.creator.instagramUrl),
        creatorDisplayName: a.creator.displayName,
        creatorAvatar: a.creator.avatarUrl,
        creatorNiche: a.creator.niche,
        creatorFollowers: a.creator.socialAccounts[0]?.shareInsightsWithBrands ? a.creator.metrics[0]?.followers ?? null : null,
        creatorEngagementRate: a.creator.socialAccounts[0]?.shareInsightsWithBrands ? a.creator.metrics[0]?.engagementRate ?? null : null,
        creatorIsVerified: a.creator.isVerified,
        creatorInstagramVerified: Boolean(a.creator.socialAccounts[0]),
        proposedPrice: a.proposedPrice,
        message: a.message,
        status: a.status,
        appliedAt: a.appliedAt,
        updatedAt: a.updatedAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    });
  } catch (error: unknown) {
    console.error("Applications API error:", error);
    return NextResponse.json(
      { error: "Unable to load applications." },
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
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Application ID is required" }, { status: 400 });
    }

    const body = await req.json();
    const { status, proposedPrice, message } = body;

    const application = await prisma.campaignApplication.findUnique({
      where: { id },
      include: { campaign: true },
    });

    if (!application) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    if (application.brandId !== brandProfile.id) {
      return NextResponse.json({ error: "Not authorized to modify this application" }, { status: 403 });
    }

    const updated = await prisma.campaignApplication.update({
      where: { id },
      data: {
        status: status ?? application.status,
        proposedPrice: proposedPrice !== undefined ? proposedPrice : application.proposedPrice,
        message: message !== undefined ? message : application.message,
      },
    });

    // If accepted, create a collaboration
    if (status === "ACCEPTED" && application.status !== "ACCEPTED") {
      await prisma.collaboration.create({
        data: {
          campaignId: application.campaignId,
          creatorId: application.creatorId,
          brandId: brandProfile.id,
          agreedPayment: application.proposedPrice,
          status: "ACCEPTED",
        },
      });
    }

    return NextResponse.json({
      success: true,
      application: {
        id: updated.id,
        status: updated.status,
        proposedPrice: updated.proposedPrice,
        message: updated.message,
        updatedAt: updated.updatedAt,
      },
    });
  } catch (error: unknown) {
    console.error("Update application error:", error);
    return NextResponse.json(
      { error: "Unable to update application." },
      { status: 500 }
    );
  }
}
