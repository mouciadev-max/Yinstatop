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
    const search = searchParams.get("search") ?? "";
    const category = searchParams.get("category") ?? "all";
    const platform = searchParams.get("platform") ?? "all";
    const minBudget = searchParams.get("minBudget") ?? "";
    const maxBudget = searchParams.get("maxBudget") ?? "";
    const minFollowers = searchParams.get("minFollowers") ?? "";
    const sort = searchParams.get("sort") ?? "recent";
    const page = Number(searchParams.get("page")) || 1;
    const limit = Math.min(Number(searchParams.get("limit")) || 20, 50);

    const where: Record<string, unknown> = {
      status: "PUBLISHED",
    };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { categories: { contains: search, mode: "insensitive" } },
      ];
    }

    if (category && category !== "all") {
      where.categories = { contains: category, mode: "insensitive" };
    }

    if (platform && platform !== "all") {
      where.platform = platform;
    }

    if (minBudget) {
      where.totalBudget = { ...(where.totalBudget as object), gte: Number(minBudget) };
    }

    if (maxBudget) {
      where.totalBudget = { ...(where.totalBudget as object), lte: Number(maxBudget) };
    }

    if (minFollowers) {
      where.minFollowers = { lte: Number(minFollowers) };
    }

    const orderBy: Record<string, string> = {};
    if (sort === "recent") orderBy.createdAt = "desc";
    if (sort === "budget_high") orderBy.totalBudget = "desc";
    if (sort === "budget_low") orderBy.totalBudget = "asc";
    if (sort === "deadline") orderBy.applicationDeadline = "asc";

    const [total, campaigns] = await prisma.$transaction([
      prisma.campaign.count({ where }),
      prisma.campaign.findMany({
        where,
        include: {
          brand: {
            select: {
              id: true,
              companyName: true,
              avatarUrl: true,
            },
          },
          _count: {
            select: { applications: true },
          },
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      campaigns: campaigns.map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description ?? "",
        categories: c.categories ?? "",
        platform: c.platform ?? "",
        totalBudget: c.totalBudget,
        creatorBudget: c.creatorBudget,
        minFollowers: c.minFollowers,
        minEngagementRate: c.minEngagementRate,
        creatorsRequired: c.creatorsRequired,
        deliverables: c.deliverables ?? "",
        startDate: c.startDate,
        endDate: c.endDate,
        applicationDeadline: c.applicationDeadline,
        status: c.status,
        brandName: c.brand.companyName ?? "Unknown Brand",
        brandAvatar: c.brand.avatarUrl,
        applicationCount: c._count.applications,
        createdAt: c.createdAt,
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
    console.error("Creator campaigns API error:", error);
    return NextResponse.json(
      { error: "Unable to load campaigns." },
      { status: 500 }
    );
  }
}
