import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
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

    const campaigns = await prisma.campaign.findMany({
      where: { brandId: brandProfile.id },
      include: {
        _count: {
          select: { applications: true, collaborations: true },
        },
      },
    });

    const collaborations = await prisma.collaboration.findMany({
      where: { brandId: brandProfile.id },
    });

    const totalBudget = campaigns.reduce((sum, c) => sum + Number(c.totalBudget), 0);
    const totalCampaigns = campaigns.length;
    const activeCampaigns = campaigns.filter(
      (c) => c.status === "ACTIVE" || c.status === "PUBLISHED"
    ).length;
    const totalApplications = campaigns.reduce(
      (sum, c) => sum + c._count.applications,
      0
    );
    const totalCollaborations = collaborations.length;

    const requestedDays = Number(new URL(request.url).searchParams.get("days"));
    const days = [7, 30, 90].includes(requestedDays) ? requestedDays : 30;
    const since = new Date();
    since.setDate(since.getDate() - days);
    const brandMetrics = await prisma.brandMetricSnapshot.findMany({
      where: { brandId: brandProfile.id },
      orderBy: { recordedAt: "desc" },
      take: 90,
    });

    return NextResponse.json({
      stats: {
        totalCampaigns,
        activeCampaigns,
        totalApplications,
        totalCollaborations,
        totalBudget,
        totalReach: brandMetrics[0]?.totalReach || 0,
        totalImpressions: brandMetrics[0]?.totalImpressions || 0,
        totalLikes: brandMetrics[0]?.totalLikes || 0,
        totalComments: brandMetrics[0]?.totalComments || 0,
        totalShares: brandMetrics[0]?.totalShares || 0,
        totalSaves: brandMetrics[0]?.totalSaves || 0,
        totalSpend: brandMetrics[0]?.totalSpend || 0,
      },
      chartData: brandMetrics
        .filter((metric) => metric.recordedAt >= since)
        .slice()
        .reverse()
        .map((m) => ({
          date: m.recordedAt.toISOString().split("T")[0],
          reach: m.totalReach,
          impressions: m.totalImpressions,
          likes: m.totalLikes,
          comments: m.totalComments,
          spend: m.totalSpend,
        })),
    });
  } catch (error: unknown) {
    console.error("Analytics API error:", error);
    return NextResponse.json(
      { error: "Unable to load analytics." },
      { status: 500 }
    );
  }
}
