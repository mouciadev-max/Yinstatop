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

    const [total, campaigns] = await prisma.$transaction([
      prisma.campaign.count({ where }),
      prisma.campaign.findMany({
        where,
        include: {
          _count: {
            select: { applications: true, collaborations: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      campaigns: campaigns.map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description,
        product: c.product,
        objective: c.objective,
        targetAudience: c.targetAudience,
        categories: c.categories,
        location: c.location,
        platform: c.platform,
        minFollowers: c.minFollowers,
        maxFollowers: c.maxFollowers,
        minEngagementRate: c.minEngagementRate,
        creatorsRequired: c.creatorsRequired,
        totalBudget: c.totalBudget,
        minBudget: c.minBudget,
        maxBudget: c.maxBudget,
        creatorBudget: c.creatorBudget,
        deliverables: c.deliverables,
        startDate: c.startDate,
        endDate: c.endDate,
        applicationDeadline: c.applicationDeadline,
        status: c.status,
        applicationCount: c._count.applications,
        collaborationCount: c._count.collaborations,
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
    console.error("Campaigns API error:", error);
    return NextResponse.json(
      { error: "Unable to load campaigns." },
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
      creatorBudget,
      deliverables,
      startDate,
      endDate,
      applicationDeadline,
      status = "DRAFT",
    } = body;

    if (!title) {
      return NextResponse.json({ error: "Campaign title is required" }, { status: 400 });
    }

    const minBudgetVal = Number(minBudget ?? 0);
    const maxBudgetVal = Number(maxBudget ?? 0);

    if (minBudgetVal > 0 && maxBudgetVal > 0 && minBudgetVal > maxBudgetVal) {
      return NextResponse.json(
        { error: "Minimum budget cannot exceed maximum budget." },
        { status: 400 }
      );
    }

    const campaign = await prisma.campaign.create({
      data: {
        brandId: brandProfile.id,
        title,
        description: description ?? null,
        product: product ?? null,
        objective: objective ?? null,
        targetAudience: targetAudience ?? null,
        categories: categories ?? null,
        location: location ?? null,
        platform: platform ?? null,
        minFollowers: minFollowers ?? 0,
        maxFollowers: maxFollowers ?? 0,
        minEngagementRate: minEngagementRate ?? 0,
        creatorsRequired: creatorsRequired ?? 1,
        minBudget: minBudgetVal,
        maxBudget: maxBudgetVal,
        totalBudget: maxBudgetVal || 0,
        creatorBudget: creatorBudget ?? null,
        deliverables: Array.isArray(deliverables) ? deliverables.join(",") : (deliverables ?? null),
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        applicationDeadline: applicationDeadline ? new Date(applicationDeadline) : null,
        status,
      },
    });

    return NextResponse.json({
      success: true,
      campaign: {
        id: campaign.id,
        title: campaign.title,
        status: campaign.status,
        createdAt: campaign.createdAt,
      },
    });
  } catch (error: unknown) {
    console.error("Create campaign error:", error);
    return NextResponse.json(
      { error: "Unable to create campaign." },
      { status: 500 }
    );
  }
}
