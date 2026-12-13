import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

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
    const campaignId = searchParams.get("campaignId");
    const creatorId = searchParams.get("creatorId");
    const status = searchParams.get("status");
    const page = Number(searchParams.get("page")) || 1;
    const limit = Math.min(Number(searchParams.get("limit")) || 50, 100);

    const where: Record<string, unknown> = { brandId: brandProfile.id };
    if (campaignId) where.campaignId = campaignId;
    if (creatorId) where.creatorId = creatorId;
    if (status && status !== "all") where.status = status;

    const [total, invitations] = await prisma.$transaction([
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
      invitations: invitations.map((inv) => ({
        id: inv.id,
        campaignId: inv.campaignId,
        campaignTitle: inv.campaign.title,
        campaignStatus: inv.campaign.status,
        creatorId: inv.creatorId,
        creatorUsername: inv.creator.username,
        creatorDisplayName: inv.creator.displayName,
        creatorAvatar: inv.creator.avatarUrl,
        creatorNiche: inv.creator.niche,
        creatorIsVerified: inv.creator.isVerified,
        proposedPrice: inv.proposedPrice,
        message: inv.message,
        status: inv.status,
        appliedAt: inv.appliedAt,
        updatedAt: inv.updatedAt,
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
    console.error("Campaign invitations API error:", error);
    return NextResponse.json(
      { error: "Unable to load campaign invitations." },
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
    const { campaignId, creatorId, message, proposedPrice } = body;

    if (!campaignId || !creatorId) {
      return NextResponse.json(
        { error: "Campaign ID and Creator ID are required." },
        { status: 400 }
      );
    }

    // Verify the campaign belongs to this brand
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    }

    if (campaign.brandId !== brandProfile.id) {
      return NextResponse.json(
        { error: "Not authorized to invite creators to this campaign." },
        { status: 403 }
      );
    }

    if (campaign.status !== "PUBLISHED" && campaign.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Only published campaigns can invite creators." },
        { status: 400 }
      );
    }

    // Verify the creator exists
    const creator = await prisma.creatorProfile.findUnique({
      where: { id: creatorId },
    });

    if (!creator) {
      return NextResponse.json({ error: "Creator not found." }, { status: 404 });
    }

    // Check for existing pending invitation/application
    const existing = await prisma.campaignApplication.findUnique({
      where: { campaignId_creatorId: { campaignId, creatorId } },
    });

    if (existing) {
      return NextResponse.json(
        { error: "An invitation or application already exists for this creator and campaign." },
        { status: 409 }
      );
    }

    // Create the invitation (using CampaignApplication model as brand-initiated application)
    const invitation = await prisma.campaignApplication.create({
      data: {
        campaignId,
        creatorId,
        brandId: brandProfile.id,
        proposedPrice: proposedPrice ?? null,
        message: message ?? null,
        status: "PENDING",
      },
      include: {
        campaign: { select: { id: true, title: true } },
        creator: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            niche: true,
            isVerified: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      invitation: {
        id: invitation.id,
        campaignId: invitation.campaignId,
        creatorId: invitation.creatorId,
        status: invitation.status,
        appliedAt: invitation.appliedAt,
      },
    });
  } catch (error: unknown) {
    console.error("Create invitation error:", error);
    return NextResponse.json(
      { error: "Unable to send invitation." },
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
      return NextResponse.json({ error: "Invitation ID is required" }, { status: 400 });
    }

    const body = await req.json();
    const { status } = body;

    if (!status || !["ACCEPTED", "REJECTED", "WITHDRAWN"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status. Use ACCEPTED, REJECTED, or WITHDRAWN." },
        { status: 400 }
      );
    }

    const invitation = await prisma.campaignApplication.findUnique({
      where: { id },
    });

    if (!invitation) {
      return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
    }

    if (invitation.brandId !== brandProfile.id) {
      return NextResponse.json(
        { error: "Not authorized to modify this invitation." },
        { status: 403 }
      );
    }

    if (invitation.status !== "PENDING") {
      return NextResponse.json(
        { error: "Only pending invitations can be modified." },
        { status: 400 }
      );
    }

    const updated = await prisma.campaignApplication.update({
      where: { id },
      data: { status },
    });

    // If accepted, create a collaboration
    if (status === "ACCEPTED") {
      await prisma.collaboration.create({
        data: {
          campaignId: invitation.campaignId,
          creatorId: invitation.creatorId,
          brandId: brandProfile.id,
          agreedPayment: invitation.proposedPrice,
          status: "ACCEPTED",
        },
      });
    }

    return NextResponse.json({
      success: true,
      invitation: {
        id: updated.id,
        status: updated.status,
        updatedAt: updated.updatedAt,
      },
    });
  } catch (error: unknown) {
    console.error("Update invitation error:", error);
    return NextResponse.json(
      { error: "Unable to update invitation." },
      { status: 500 }
    );
  }
}
