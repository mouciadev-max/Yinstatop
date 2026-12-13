import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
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

    const { id } = await params;

    const campaign = await prisma.campaign.findUnique({
      where: { id },
      include: {
        brand: {
          select: {
            id: true,
            companyName: true,
            avatarUrl: true,
            industry: true,
            website: true,
          },
        },
      },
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

    return NextResponse.json({
      campaign: {
        id: campaign.id,
        title: campaign.title,
        description: campaign.description ?? "",
        product: campaign.product ?? "",
        objective: campaign.objective ?? "",
        targetAudience: campaign.targetAudience ?? "",
        categories: campaign.categories ?? "",
        location: campaign.location ?? "",
        platform: campaign.platform ?? "",
        minFollowers: campaign.minFollowers,
        minEngagementRate: campaign.minEngagementRate,
        creatorsRequired: campaign.creatorsRequired,
        totalBudget: campaign.totalBudget,
        creatorBudget: campaign.creatorBudget,
        deliverables: campaign.deliverables ?? "",
        startDate: campaign.startDate,
        endDate: campaign.endDate,
        applicationDeadline: campaign.applicationDeadline,
        status: campaign.status,
        brandName: campaign.brand.companyName ?? "Unknown Brand",
        brandAvatar: campaign.brand.avatarUrl,
        brandIndustry: campaign.brand.industry,
        brandWebsite: campaign.brand.website,
        createdAt: campaign.createdAt,
        updatedAt: campaign.updatedAt,
      },
    });
  } catch (error: unknown) {
    console.error("Campaign details API error:", error);
    return NextResponse.json(
      { error: "Unable to load campaign details." },
      { status: 500 }
    );
  }
}
