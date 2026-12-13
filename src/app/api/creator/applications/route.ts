import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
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
    });

    if (!creatorProfile) {
      return NextResponse.json({ error: "Creator profile not found" }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") ?? "all";
    const page = Number(searchParams.get("page")) || 1;
    const limit = Math.min(Number(searchParams.get("limit")) || 20, 50);

    const where: Record<string, unknown> = { creatorId: creatorProfile.id };
    if (status && status !== "all") {
      where.status = status;
    }

    const [total, applications] = await prisma.$transaction([
      prisma.campaignApplication.count({ where }),
      prisma.campaignApplication.findMany({
        where,
        include: {
          campaign: {
            select: {
              id: true,
              title: true,
              status: true,
              totalBudget: true,
              minBudget: true,
              maxBudget: true,
              creatorBudget: true,
              applicationDeadline: true,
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
        totalBudget: a.campaign.totalBudget,
        minBudget: a.campaign.minBudget,
        maxBudget: a.campaign.maxBudget,
        creatorBudget: a.campaign.creatorBudget,
        applicationDeadline: a.campaign.applicationDeadline,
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
    console.error("Creator applications API error:", error);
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
    if (user.role !== "CREATOR") {
      return NextResponse.json({ error: "Creator access only" }, { status: 403 });
    }

    const creatorProfile = await prisma.creatorProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!creatorProfile) {
      return NextResponse.json({ error: "Creator profile not found" }, { status: 404 });
    }

    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }
    const { id, status } = body as { id?: unknown; status?: unknown };
    if (typeof id !== "string" || !id || status !== "WITHDRAWN") {
      return NextResponse.json({ error: "A valid application ID and WITHDRAWN status are required." }, { status: 400 });
    }

    const application = await prisma.campaignApplication.findUnique({
      where: { id },
      select: { id: true, creatorId: true, status: true },
    });
    if (!application || application.creatorId !== creatorProfile.id) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }
    if (application.status !== "PENDING" && application.status !== "SHORTLISTED") {
      return NextResponse.json({ error: "Only pending applications can be withdrawn." }, { status: 409 });
    }

    const updated = await prisma.campaignApplication.update({
      where: { id: application.id },
      data: { status: "WITHDRAWN" },
      select: { id: true, status: true, updatedAt: true },
    });

    return NextResponse.json({ success: true, application: updated });
  } catch (error: unknown) {
    console.error("Creator application update error:", error);
    return NextResponse.json({ error: "Unable to withdraw application." }, { status: 500 });
  }
}
