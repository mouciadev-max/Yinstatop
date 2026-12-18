import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { hasComparableRankingCohort } from "@/lib/ranking/algorithm";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "CREATOR") return NextResponse.json({ error: "Creator access required" }, { status: 403 });
  const activeInstagram = { status: "CONNECTED" as const, platform: "INSTAGRAM", OR: [{ tokenExpiresAt: null }, { tokenExpiresAt: { gt: new Date() } }] };
  const creator = await prisma.creatorProfile.findUnique({ where: { userId: user.id }, select: { id: true, niche: true, socialAccounts: { where: activeInstagram, select: { id: true } } } });
  if (!creator) return NextResponse.json({ error: "Creator profile not found" }, { status: 404 });
  const latest = creator.socialAccounts.length ? await prisma.creatorRanking.findFirst({ where: { creatorId: creator.id }, orderBy: { calculatedAt: "desc" } }) : null;
  if (!latest || Date.now() - latest.calculatedAt.getTime() > 7 * 86400_000) return NextResponse.json({ pending: true, message: "Collecting analytics before ranking eligibility." });
  const prior = await prisma.creatorRanking.findFirst({ where: { creatorId: creator.id, calculatedAt: { lt: latest.calculatedAt } }, orderBy: { calculatedAt: "desc" } });
  const sort = request.nextUrl.searchParams.get("sort") ?? "overall";
  const order = sort === "growth" ? { growthScore: "desc" as const } : sort === "engagement" ? { engagementScore: "desc" as const } : sort === "popularity" ? { audienceScore: "desc" as const } : { position: "asc" as const };
  const cohort = await prisma.creatorRanking.findMany({
    where: {
      calculatedAt: latest.calculatedAt,
      ...(sort === "niche" && creator.niche ? { niche: creator.niche } : {}),
      creator: { socialAccounts: { some: activeInstagram }, OR: [{ id: creator.id }, { socialAccounts: { some: { ...activeInstagram, shareInsightsWithBrands: true } } }] },
    },
    orderBy: [order, { creatorId: "asc" }], take: 50,
    include: { creator: { select: { username: true, displayName: true, avatarUrl: true, niche: true, followers: true, engagementRate: true, socialAccounts: { where: activeInstagram, select: { id: true } } } } },
  });
  if (!hasComparableRankingCohort(cohort.length)) return NextResponse.json({ pending: true, message: "Building a comparable Creator cohort. Rankings appear after at least two visible connected creators have enough recent history." });
  const current = cohort.find((row) => row.creatorId === creator.id);
  return NextResponse.json({
    pending: false,
    current: current ? { ...current, movement: prior?.position != null && current.position != null ? prior.position - current.position : null, instagramConnected: Boolean(current.creator.socialAccounts.length) } : null,
    cohort: cohort.map(({ creatorId, overallScore, position, niche, followerCategory, dataCompleteness, creator }) => ({ creatorId, score: overallScore, position, niche, followerCategory, dataCompleteness, instagramConnected: Boolean(creator.socialAccounts.length), creator })),
    sort,
  });
}
