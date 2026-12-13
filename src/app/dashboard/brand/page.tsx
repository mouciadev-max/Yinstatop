import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import {
  Activity,
  ArrowUpRight,
  BriefcaseBusiness,
  Clock3,
  CreditCard,
  Inbox,
  Plus,
  Target,
  Users,
} from "lucide-react";
import StatCard from "@/components/shared/StatCard";
import EmptyState from "@/components/shared/EmptyState";
import { formatINR } from "@/lib/utils/format";

export const metadata = { title: "Brand overview — Yinstatop" };

export default async function BrandOverviewPage() {
  const user = await getCurrentUser();

  const brandProfile = await prisma.brandProfile.findUnique({
    where: { userId: user?.id ?? "" },
  });

  const campaigns = await prisma.campaign.findMany({
    where: { brandId: brandProfile?.id ?? "" },
    include: {
      applications: true,
      collaborations: {
        include: {
          creator: {
            select: {
              socialAccounts: {
                where: { platform: "INSTAGRAM", status: "CONNECTED" },
                select: { shareInsightsWithBrands: true },
                take: 1,
              },
              metrics: {
                where: { metricSource: { in: ["instagram_login", "meta_unified"] } },
                orderBy: { recordedAt: "desc" },
                take: 1,
                select: { engagementRate: true },
              },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const totalCampaigns = campaigns.length;
  const activeCampaigns = campaigns.filter(
    (campaign) => campaign.status === "ACTIVE" || campaign.status === "PUBLISHED",
  ).length;
  const totalApplications = campaigns.reduce((sum, campaign) => sum + campaign.applications.length, 0);
  const pendingApplications = campaigns.reduce(
    (sum, campaign) => sum + campaign.applications.filter((application) => application.status === "PENDING").length,
    0,
  );
  const totalCollaborations = campaigns.reduce((sum, campaign) => sum + campaign.collaborations.length, 0);
  const totalBudget = campaigns.reduce((sum, campaign) => sum + Number(campaign.totalBudget), 0);
  const engagementRates = campaigns.flatMap((campaign) =>
    campaign.collaborations
      .filter((collaboration) => collaboration.creator.socialAccounts[0]?.shareInsightsWithBrands)
      .map((collaboration) => collaboration.creator.metrics[0]?.engagementRate)
      .filter((rate): rate is number => rate !== null && rate !== undefined),
  );
  const averageEngagement = engagementRates.length
    ? engagementRates.reduce((sum, rate) => sum + rate, 0) / engagementRates.length
    : null;

  const recentCampaigns = campaigns.slice(0, 5);
  const pendingAppList = campaigns
    .flatMap((campaign) =>
      campaign.applications
        .filter((application) => application.status === "PENDING")
        .map((application) => ({ ...application, campaignTitle: campaign.title })),
    )
    .sort((a, b) => b.appliedAt.getTime() - a.appliedAt.getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:space-y-8 lg:px-8 lg:py-9">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Brand workspace</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[var(--color-ink)] sm:text-4xl">
            Overview
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--color-muted)] sm:text-base">
            Campaign activity and applications for {brandProfile?.companyName || user?.name || "your brand"}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/brand/discover-creators"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-4 text-sm font-semibold text-[var(--color-ink-2)] transition hover:border-[var(--color-rule-2)] hover:bg-[var(--color-paper-2)]"
          >
            <Users aria-hidden="true" className="h-4 w-4" />
            Discover creators
          </Link>
          <Link
            href="/dashboard/brand/campaigns/create"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-deep)]"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            New campaign
          </Link>
        </div>
      </header>

      <section aria-label="Campaign summary" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard title="Campaigns" value={totalCampaigns.toLocaleString()} label="all statuses" icon={<BriefcaseBusiness className="h-5 w-5" />} />
        <StatCard title="Active campaigns" value={activeCampaigns.toLocaleString()} label="currently published" icon={<Activity className="h-5 w-5" />} />
        <StatCard title="Applications" value={totalApplications.toLocaleString()} label={pendingApplications ? `${pendingApplications} awaiting review` : "received"} icon={<Inbox className="h-5 w-5" />} />
        <StatCard title="Collaborations" value={totalCollaborations.toLocaleString()} label="from your campaigns" icon={<Users className="h-5 w-5" />} />
        <StatCard title="Campaign budget" value={formatINR(totalBudget)} label="combined campaign budgets" icon={<CreditCard className="h-5 w-5" />} />
        <StatCard title="Shared creator engagement" value={averageEngagement === null ? "Unavailable" : `${averageEngagement.toFixed(1)}%`} label={averageEngagement === null ? "no opted-in metrics available" : "opted-in collaboration average"} icon={<Target className="h-5 w-5" />} />
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,.8fr)]">
        <section aria-labelledby="recent-campaigns" className="min-w-0 rounded-2xl border border-[var(--color-rule)] bg-white p-4 shadow-[var(--shadow-card)] sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 id="recent-campaigns" className="text-base font-semibold text-[var(--color-ink)]">Recent campaigns</h2>
              <p className="mt-1 text-xs text-[var(--color-muted)]">Your latest campaign activity and application counts.</p>
            </div>
            <Link href="/dashboard/brand/campaigns" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--color-accent)] hover:text-[var(--color-accent-deep)]">
              All campaigns <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentCampaigns.length === 0 ? (
            <EmptyState
              icon={<BriefcaseBusiness className="h-6 w-6 text-[var(--color-accent)]" />}
              title="No campaigns yet"
              description="Create a campaign when you are ready to invite creators or review applications."
              action={<Link href="/dashboard/brand/campaigns/create" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-accent-deep)]"><Plus className="h-4 w-4" />Create campaign</Link>}
            />
          ) : (
            <div className="divide-y divide-[var(--color-rule)]">
              {recentCampaigns.map((campaign) => {
                const isActive = campaign.status === "ACTIVE" || campaign.status === "PUBLISHED";
                return (
                  <Link
                    href={`/dashboard/brand/campaigns/${campaign.id}`}
                    key={campaign.id}
                    className="group flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--color-paper-2)] text-[var(--color-muted)] transition group-hover:bg-[var(--color-accent-soft)] group-hover:text-[var(--color-accent)]">
                        <BriefcaseBusiness aria-hidden="true" className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--color-ink)] group-hover:text-[var(--color-accent)]">{campaign.title}</p>
                        <p className="mt-1 text-xs text-[var(--color-muted)]">Created {campaign.createdAt.toLocaleDateString()} · {campaign.applications.length} applications</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-4 pl-12 sm:justify-end sm:pl-0">
                      <div className="sm:text-right">
                        <p className="text-sm font-semibold tabular-nums text-[var(--color-ink)]">{formatINR(Number(campaign.totalBudget))}</p>
                        <span className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${isActive ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-muted)]"}`}>
                          {campaign.status.toLowerCase()}
                        </span>
                      </div>
                      <ArrowUpRight aria-hidden="true" className="h-4 w-4 text-[var(--color-muted)] transition group-hover:text-[var(--color-accent)]" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section aria-labelledby="applications-to-review" className="min-w-0 rounded-2xl border border-[var(--color-rule)] bg-white p-4 shadow-[var(--shadow-card)] sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 id="applications-to-review" className="text-base font-semibold text-[var(--color-ink)]">Applications to review</h2>
              <p className="mt-1 text-xs text-[var(--color-muted)]">Pending responses across your campaigns.</p>
            </div>
            <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-[var(--color-paper-2)] px-2 text-xs font-semibold tabular-nums text-[var(--color-ink-2)]">{pendingApplications}</span>
          </div>

          {pendingAppList.length === 0 ? (
            <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-rule-2)] bg-[var(--background)] px-5 py-8 text-center">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-[var(--color-muted)] shadow-sm"><Inbox aria-hidden="true" className="h-5 w-5" /></span>
              <p className="mt-3 text-sm font-medium text-[var(--color-ink)]">You are all caught up</p>
              <p className="mt-1 max-w-xs text-xs leading-5 text-[var(--color-muted)]">New creator applications will appear here when they arrive.</p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-rule)]">
              {pendingAppList.map((application) => (
                <div key={application.id} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)]"><Clock3 aria-hidden="true" className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[var(--color-ink)]">New creator application</p>
                    <p className="mt-0.5 truncate text-xs text-[var(--color-muted)]">{application.campaignTitle} · {application.appliedAt.toLocaleDateString()}</p>
                  </div>
                  <Link href="/dashboard/brand/applications" className="shrink-0 rounded-lg border border-[var(--color-rule)] px-3 py-1.5 text-xs font-semibold text-[var(--color-ink-2)] transition hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]">Review</Link>
                </div>
              ))}
            </div>
          )}

          <Link href="/dashboard/brand/applications" className="mt-5 inline-flex items-center gap-1.5 border-t border-[var(--color-rule)] pt-4 text-xs font-semibold text-[var(--color-accent)] hover:text-[var(--color-accent-deep)]">
            Open applications <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </section>
      </div>
    </div>
  );
}
