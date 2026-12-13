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
    const status = searchParams.get("status");
    const page = Number(searchParams.get("page")) || 1;
    const limit = Math.min(Number(searchParams.get("limit")) || 10, 50);

    const where: Record<string, unknown> = { brandId: brandProfile.id };
    if (status && status !== "all") {
      where.status = status;
    }

    const [total, collaborations] = await prisma.$transaction([
      prisma.collaboration.count({ where }),
      prisma.collaboration.findMany({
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
          deliverables: true,
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      collaborations: collaborations.map((c) => ({
        id: c.id,
        campaignId: c.campaignId,
        campaignTitle: c.campaign.title,
        campaignStatus: c.campaign.status,
        creatorId: c.creatorId,
        creatorUsername: c.creator.username,
        creatorDisplayName: c.creator.displayName,
        creatorAvatar: c.creator.avatarUrl,
        creatorNiche: c.creator.niche,
        creatorIsVerified: c.creator.isVerified,
        agreedPayment: c.agreedPayment,
        status: c.status,
        submittedAt: c.submittedAt,
        approvedAt: c.approvedAt,
        completedAt: c.completedAt,
        deliverables: c.deliverables.map((d) => ({
          id: d.id,
          type: d.type,
          status: d.status,
          submittedContent: d.submittedContent,
          submittedAt: d.submittedAt,
          reviewedAt: d.reviewedAt,
          feedback: d.feedback,
        })),
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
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
    console.error("Collaborations API error:", error);
    return NextResponse.json(
      { error: "Unable to load collaborations." },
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
      return NextResponse.json({ error: "Collaboration ID is required" }, { status: 400 });
    }

    const body = await req.json();
    const { status, deliverableId, deliverableStatus, feedback } = body;

    const collaboration = await prisma.collaboration.findUnique({
      where: { id },
    });

    if (!collaboration) {
      return NextResponse.json({ error: "Collaboration not found" }, { status: 404 });
    }

    if (collaboration.brandId !== brandProfile.id) {
      return NextResponse.json({ error: "Not authorized to modify this collaboration" }, { status: 403 });
    }

    const updateData: Record<string, unknown> = {};
    if (status !== undefined) updateData.status = status;
    if (status === "APPROVED" || status === "COMPLETED") {
      updateData.approvedAt = new Date();
    }
    if (status === "COMPLETED") {
      updateData.completedAt = new Date();
    }

    const updated = await prisma.collaboration.update({
      where: { id },
      data: updateData,
    });

    // Update deliverable status if provided
    if (deliverableId && deliverableStatus) {
      await prisma.campaignDeliverable.update({
        where: { id: deliverableId },
        data: {
          status: deliverableStatus,
          reviewedAt: new Date(),
          feedback: feedback ?? null,
        },
      });
    }

    return NextResponse.json({
      success: true,
      collaboration: {
        id: updated.id,
        status: updated.status,
        approvedAt: updated.approvedAt,
        completedAt: updated.completedAt,
      },
    });
  } catch (error: unknown) {
    console.error("Update collaboration error:", error);
    return NextResponse.json(
      { error: "Unable to update collaboration." },
      { status: 500 }
    );
  }
}
