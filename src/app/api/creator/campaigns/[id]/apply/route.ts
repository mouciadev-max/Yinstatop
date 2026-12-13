import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { evaluateCreatorCampaignEligibility } from "@/lib/campaign/eligibility";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "CREATOR") {
      return NextResponse.json({ error: "Creator access only" }, { status: 403 });
    }

    const creatorProfile = await prisma.creatorProfile.findUnique({
      where: { userId: user.id },
      include: {
        socialAccounts: { where: { platform: "INSTAGRAM", status: "CONNECTED" }, take: 1, select: { id: true } },
        metrics: { where: { metricSource: { in: ["instagram_login", "meta_unified"] } }, orderBy: { recordedAt: "desc" }, take: 1, select: { followers: true, engagementRate: true } },
      },
    });

    if (!creatorProfile) {
      return NextResponse.json({ error: "Creator profile not found" }, { status: 404 });
    }

    const { id } = await params;

    const campaign = await prisma.campaign.findUnique({
      where: { id },
    });

    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    if (campaign.status !== "PUBLISHED" && campaign.status !== "ACTIVE") {
      return NextResponse.json({ error: "Campaign is not accepting applications" }, { status: 403 });
    }

    const now = new Date();
    if (campaign.applicationDeadline && campaign.applicationDeadline < now) {
      return NextResponse.json({ error: "Application deadline has passed" }, { status: 403 });
    }

    // Only explicit, synchronized Instagram metrics can fail numeric campaign requirements.
    const metrics = creatorProfile.socialAccounts.length ? creatorProfile.metrics[0] ?? null : null;
    const eligibility = evaluateCreatorCampaignEligibility(metrics, campaign);
    if (!eligibility.meetsRequirements) {
      return NextResponse.json(
        { error: "Your connected Instagram metrics do not meet this campaign's numeric requirements." },
        { status: 403 }
      );
    }

    // Prevent duplicate applications
    const existing = await prisma.campaignApplication.findUnique({
      where: {
        campaignId_creatorId: { campaignId: id, creatorId: creatorProfile.id },
      },
    });

    if (existing) {
      return NextResponse.json({ error: "You have already applied to this campaign." }, { status: 409 });
    }

    const body = await req.json();
    const { message, proposedPrice } = body;

    const application = await prisma.campaignApplication.create({
      data: {
        campaignId: id,
        creatorId: creatorProfile.id,
        brandId: campaign.brandId,
        message: message ?? null,
        proposedPrice: proposedPrice !== undefined && proposedPrice !== "" ? Number(proposedPrice) : null,
        status: "PENDING",
      },
      include: {
        campaign: { select: { id: true, title: true, brandId: true } },
      },
    });

    // Notify the brand about the new application
    await prisma.notification.create({
      data: {
        brandId: campaign.brandId,
        type: "NEW_APPLICATION",
        title: "New Campaign Application",
        content: `${creatorProfile.displayName ?? user.name} applied to your campaign "${campaign.title}".`,
        link: `/dashboard/brand/applications`,
      },
    });

    return NextResponse.json({
      success: true,
      application: {
        id: application.id,
        campaignId: application.campaignId,
        status: application.status,
        proposedPrice: application.proposedPrice,
        message: application.message,
        appliedAt: application.appliedAt,
        eligibilityVerified: eligibility.verified,
      },
    });
  } catch (error: unknown) {
    console.error("Submit application error:", error);
    return NextResponse.json(
      { error: "Unable to submit application." },
      { status: 500 }
    );
  }
}
