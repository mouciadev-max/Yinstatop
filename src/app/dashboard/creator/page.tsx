import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import WelcomeSection from "@/components/dashboard/WelcomeSection";
import StatCard from "@/components/dashboard/StatCard";
import PerformanceChart from "@/components/dashboard/PerformanceChart";
import ProfileSummary from "@/components/dashboard/ProfileSummary";
import RecentActivity from "@/components/dashboard/RecentActivity";
import TopContent from "@/components/dashboard/TopContent";
import { Users, Activity as ActivityIcon, Target, TrendingUp, ArrowUpRight, Camera, Check } from "lucide-react";
import { AnimatedSection, StaggerContainer, StaggerItem } from "@/components/shared/motion";
import { hasComparableRankingCohort } from "@/lib/ranking/algorithm";

export const metadata = {
  title: "Overview - Creator Dashboard - Yinstatop",
};

export default async function CreatorDashboardPage() {
  const user = await getCurrentUser();

  const profile = await prisma.creatorProfile.findUnique({
    where: { userId: user?.id ?? "" },
    include: {
      metrics: { where: { metricSource: { in: ["instagram_login", "meta_unified"] } }, orderBy: { recordedAt: "desc" }, take: 2 },
      socialAccounts: { where: { platform: "INSTAGRAM" }, select: { username: true, status: true, lastSuccessfulSyncAt: true } },
      rankings: { orderBy: { calculatedAt: "desc" }, take: 1, select: { overallScore: true, position: true, calculatedAt: true } },
    },
  });

  const hasProfile = Boolean(profile);
  const hasVerifiedInstagram = Boolean(profile?.socialAccounts.some((account) => account.status === "CONNECTED"));
  const rankingCandidate = hasVerifiedInstagram ? profile?.rankings[0] ?? null : null;
  const rankingCohortSize = rankingCandidate ? await prisma.creatorRanking.count({ where: { calculatedAt: rankingCandidate.calculatedAt } }) : 0;
  const latestRanking = hasComparableRankingCohort(rankingCohortSize) ? rankingCandidate : null;
  const provisionalPosition = rankingCandidate?.position && !latestRanking ? rankingCandidate.position : null;
  const latestMetric = profile?.metrics?.[0];
  const previousMetric = profile?.metrics?.[1];
  const instagramMedia = hasVerifiedInstagram && profile
    ? await prisma.mediaInsight.findMany({
        where: { creatorId: profile.id },
        orderBy: [{ lastSyncedAt: "desc" }, { publishedAt: "desc" }],
        take: 20,
        select: {
          id: true,
          mediaType: true,
          caption: true,
          permalink: true,
          publishedAt: true,
          likes: true,
          comments: true,
          reach: true,
          views: true,
          shares: true,
          saves: true,
          totalInteractions: true,
        },
      })
    : [];
  const topInstagramMedia = instagramMedia
    .sort((a, b) => (b.totalInteractions ?? -1) - (a.totalInteractions ?? -1))
    .slice(0, 6);
  const followers = hasVerifiedInstagram ? latestMetric?.followers ?? null : null;
  const totalReach = hasVerifiedInstagram ? latestMetric?.totalReach ?? latestMetric?.reach ?? null : null;
  const engagementRate = hasVerifiedInstagram ? latestMetric?.engagementRate ?? null : null;
  const growth =
    latestMetric?.followers &&
    previousMetric?.followers &&
    previousMetric.followers > 0
      ? ((latestMetric.followers - previousMetric.followers) /
          previousMetric.followers) *
        100
      : null;

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:space-y-8 lg:px-8 lg:py-9">
      <AnimatedSection>
        <WelcomeSection name={user?.name ?? "Creator"} />
      </AnimatedSection>

      <StaggerContainer className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StaggerItem>
          <StatCard
            title="Followers"
            value={followers === null ? "—" : followers.toLocaleString()}
            label={hasVerifiedInstagram ? "Latest Instagram sync" : "Connect Instagram"}
            icon={<Users className="w-5 h-5" />}
          />
        </StaggerItem>
        <StaggerItem delay={0.1}>
          <StatCard
            title="Engagement rate"
            value={engagementRate === null ? "—" : engagementRate.toFixed(2)}
            label={engagementRate === null ? "No authorized metric" : "% of audience"}
            icon={<ActivityIcon className="w-5 h-5" />}
          />
        </StaggerItem>
        <StaggerItem delay={0.2}>
          <StatCard
            title="Reach"
            value={
              totalReach !== null ? totalReach.toLocaleString() : "—"
            }
            label={
              totalReach !== null ? "Latest Instagram sync" : "No authorized metric"
            }
            icon={<Target className="w-5 h-5" />}
          />
        </StaggerItem>
        <StaggerItem delay={0.3}>
          <StatCard
            title="Follower change"
            value={growth !== null ? growth.toFixed(1) + "%" : "Unavailable"}
            change={growth !== null ? (growth >= 0 ? "+" : "-") : "–"}
            changePositive={growth !== null ? growth >= 0 : false}
            label={growth !== null ? "Since previous snapshot" : "More history needed"}
            icon={<TrendingUp className="w-5 h-5" />}
          />
        </StaggerItem>
      </StaggerContainer>

      <section aria-labelledby="instagram-overview" className="rounded-2xl border border-[var(--color-rule)] bg-white p-4 shadow-[var(--shadow-card)] sm:p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
              <Camera aria-hidden="true" className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="eyebrow">Instagram account</p>
              <h2 id="instagram-overview" className="mt-1 truncate text-base font-semibold text-[var(--color-ink)]">
                {hasVerifiedInstagram ? `@${profile?.socialAccounts[0]?.username}` : "Connect a professional account"}
              </h2>
              <p className="mt-1 text-xs text-[var(--color-muted)]">
                {profile?.socialAccounts[0]?.lastSuccessfulSyncAt
                  ? `Last updated ${profile.socialAccounts[0].lastSuccessfulSyncAt.toLocaleString()}`
                  : "Authorized profile metrics will appear after the first sync."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:justify-end">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${hasVerifiedInstagram ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-muted)]"}`}>
              {hasVerifiedInstagram && <Check aria-hidden="true" className="h-3.5 w-3.5" />}
              {hasVerifiedInstagram ? "Connected" : "Not connected"}
            </span>
            <div className="rounded-xl border border-[var(--color-rule)] px-3.5 py-2">
              <p className="text-[10px] font-medium uppercase tracking-wide text-[var(--color-muted)]">Creator position</p>
              <p className="mt-0.5 text-sm font-semibold text-[var(--color-ink)]">
                {latestRanking?.position ? `#${latestRanking.position}` : provisionalPosition ? `~${provisionalPosition} provisional` : "Pending comparison"}
              </p>
            </div>
            <a href="/dashboard/creator/settings" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--color-ink)] px-4 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-deep)]">
              {hasVerifiedInstagram ? "Account settings" : "Connect Instagram"}
              <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,.85fr)]">
        <AnimatedSection className="min-w-0">
          <PerformanceChart range="30d" />
        </AnimatedSection>

        <AnimatedSection className="min-w-0">
          <ProfileSummary
            profile={
              hasProfile
                ? {
                    id: profile!.id,
                    username: profile!.username,
                    displayName: profile!.displayName,
                    name: user?.name ?? "Creator",
                    bio: profile!.bio,
                    niche: profile!.niche,
                    location: profile!.location,
                    avatarUrl: profile!.avatarUrl,
                    instagramUrl: profile!.instagramUrl,
                    youtubeUrl: profile!.youtubeUrl,
                    tiktokUrl: profile!.tiktokUrl,
                    followers,
                    engagementRate,
                    averageLikes: hasVerifiedInstagram ? latestMetric?.averageLikes ?? null : null,
                    isVerified: profile!.isVerified,
                    isInstagramVerified: hasVerifiedInstagram,
                  }
                : null
            }
          />
        </AnimatedSection>

      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,.85fr)_minmax(0,1.55fr)]">
        <AnimatedSection className="min-w-0">
          <RecentActivity />
        </AnimatedSection>

        <AnimatedSection className="min-w-0">
          <TopContent items={topInstagramMedia} connected={hasVerifiedInstagram} />
        </AnimatedSection>
      </div>
    </div>
  );
}
