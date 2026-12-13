import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const ALLOWED_STATUSES = ["DRAFT", "PUBLISHED", "ACTIVE", "PAUSED", "COMPLETED", "CANCELLED"];

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;

    const campaign = await prisma.campaign.findUnique({
      where: { id },
    });

    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    if (campaign.brandId !== brandProfile.id) {
      return NextResponse.json({ error: "Not authorized to modify this campaign" }, { status: 403 });
    }

    const body = await req.json();
    const {
      title,
      description,
      product,
      objective,
      targetAudience,
      categories,
      location,
      platform,
      minFollowers,
      maxFollowers,
      minEngagementRate,
      creatorsRequired,
      minBudget,
      maxBudget,
      totalBudget,
      creatorBudget,
      deliverables,
      startDate,
      endDate,
      applicationDeadline,
      status,
    } = body;

    if (status !== undefined && !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid campaign status" }, { status: 400 });
    }

    const minBudgetVal = minBudget !== undefined ? Number(minBudget) : undefined;
    const maxBudgetVal = maxBudget !== undefined ? Number(maxBudget) : undefined;

    if (minBudgetVal !== undefined && maxBudgetVal !== undefined && minBudgetVal > maxBudgetVal) {
      return NextResponse.json(
        { error: "Minimum budget cannot exceed maximum budget." },
        { status: 400 }
      );
    }

    const updated = await prisma.campaign.update({
      where: { id },
      data: {
        title: title !== undefined ? title : campaign.title,
        description: description !== undefined ? description : campaign.description,
        product: product !== undefined ? product : campaign.product,
        objective: objective !== undefined ? objective : campaign.objective,
        targetAudience: targetAudience !== undefined ? targetAudience : campaign.targetAudience,
        categories: categories !== undefined ? categories : campaign.categories,
        location: location !== undefined ? location : campaign.location,
        platform: platform !== undefined ? platform : campaign.platform,
        minFollowers: minFollowers !== undefined ? Number(minFollowers) : campaign.minFollowers,
        maxFollowers: maxFollowers !== undefined ? Number(maxFollowers) : campaign.maxFollowers,
        minEngagementRate: minEngagementRate !== undefined ? Number(minEngagementRate) : campaign.minEngagementRate,
        creatorsRequired: creatorsRequired !== undefined ? Number(creatorsRequired) : campaign.creatorsRequired,
        minBudget: minBudgetVal !== undefined ? minBudgetVal : campaign.minBudget,
        maxBudget: maxBudgetVal !== undefined ? maxBudgetVal : campaign.maxBudget,
        totalBudget: totalBudget !== undefined ? Number(totalBudget) : campaign.totalBudget,
        creatorBudget: creatorBudget !== undefined ? (creatorBudget === "" ? null : Number(creatorBudget)) : campaign.creatorBudget,
        deliverables: Array.isArray(deliverables) ? deliverables.join(",") : (deliverables ?? campaign.deliverables),
        startDate: startDate !== undefined ? (startDate ? new Date(startDate) : null) : campaign.startDate,
        endDate: endDate !== undefined ? (endDate ? new Date(endDate) : null) : campaign.endDate,
        applicationDeadline: applicationDeadline !== undefined ? (applicationDeadline ? new Date(applicationDeadline) : null) : campaign.applicationDeadline,
        status: status !== undefined ? status : campaign.status,
      },
    });

    return NextResponse.json({
      success: true,
      campaign: {
        id: updated.id,
        title: updated.title,
        status: updated.status,
        updatedAt: updated.updatedAt,
      },
    });
  } catch (error: unknown) {
    console.error("Update campaign error:", error);
    return NextResponse.json(
      { error: "Unable to update campaign." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;

    const campaign = await prisma.campaign.findUnique({
      where: { id },
    });

    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    if (campaign.brandId !== brandProfile.id) {
      return NextResponse.json({ error: "Not authorized to delete this campaign" }, { status: 403 });
    }

    await prisma.campaign.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Delete campaign error:", error);
    return NextResponse.json(
      { error: "Unable to delete campaign." },
      { status: 500 }
    );
  }
}
