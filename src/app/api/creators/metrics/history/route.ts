import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "CREATOR") {
      return NextResponse.json({ error: "Creator access only" }, { status: 403 });
    }

    const connected = await prisma.socialAccount.findFirst({ where: { creator: { userId: user.id }, platform: "INSTAGRAM", status: "CONNECTED" }, select: { id: true } });
    if (!connected) return NextResponse.json({ snapshots: [] });

    const snapshots = await prisma.creatorMetricSnapshot.findMany({
      where: {
        creator: {
          userId: user.id,
          socialAccounts: { some: { platform: "INSTAGRAM", status: "CONNECTED" } },
        },
        metricSource: { in: ["instagram_login", "meta_unified"] },
      },
      orderBy: { recordedAt: "asc" },
      take: 30,
      select: {
        followers: true,
        engagementRate: true,
        averageLikes: true,
        averageComments: true,
        totalReach: true,
        recordedAt: true,
      },
    });

    return NextResponse.json({ snapshots });
  } catch (error: unknown) {
    console.error("Metrics history error:", error);
    return NextResponse.json(
      { error: "Unable to load metric history." },
      { status: 500 }
    );
  }
}
