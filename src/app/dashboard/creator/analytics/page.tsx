import Link from "next/link";
import { Activity, Eye, Heart, Users } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import PerformanceChart from "@/components/dashboard/PerformanceChart";
import EmptyState from "@/components/shared/EmptyState";
import CreatorInstagramAnalytics from "@/components/dashboard/CreatorInstagramAnalytics";

export const metadata = { title: "Analytics — Creator Dashboard — Yinstatop" };

export default async function AnalyticsPage() {
  const user = await getCurrentUser();
  const profile = await prisma.creatorProfile.findUnique({
    where: { userId: user?.id ?? "" },
    select: {
      socialAccounts: { where: { platform: "INSTAGRAM", status: "CONNECTED" }, take: 1, select: { id: true } },
      metrics: {
        where: { metricSource: { in: ["instagram_login", "meta_unified"] } },
        orderBy: { recordedAt: "desc" },
        take: 1,
        select: { followers: true, engagementRate: true, averageLikes: true, totalReach: true, recordedAt: true },
      },
    },
  });
  const snapshot = profile?.socialAccounts.length ? profile.metrics[0] ?? null : null;

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Creator workspace"
        title="Analytics"
        subtitle="Review authorized metrics from your connected Instagram account and historical snapshots."
        action={<Link href="/dashboard/creator/profile" className="inline-flex h-10 items-center rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 text-sm font-semibold text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)]">Update creator profile</Link>}
      />

      <CreatorInstagramAnalytics />

      {!profile ? (
        <EmptyState
          icon={<Activity className="h-6 w-6" aria-hidden="true" />}
          title="Creator profile not found"
          description="Complete your creator profile to see metrics in this dashboard."
          action={<Link href="/dashboard/creator/profile" className="inline-flex h-10 items-center rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-white">Open profile</Link>}
        />
      ) : (
        <>
          {!snapshot && <div className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4 text-sm text-[var(--color-muted)]"><p>Connect a professional Instagram account and sync it to collect verified analytics.</p><Link href="/dashboard/creator/settings" className="mt-3 inline-flex rounded-xl bg-[#7545ED] px-4 py-2.5 font-semibold text-white">{profile.socialAccounts.length ? "Manage Instagram" : "Connect Instagram"}</Link></div>}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Followers" value={snapshot?.followers?.toLocaleString() ?? "Unavailable"} label={snapshot ? "latest Instagram sync" : "connect Instagram to collect"} icon={<Users className="h-5 w-5" />} />
            <StatCard title="Engagement rate" value={snapshot?.engagementRate == null ? "Unavailable" : `${snapshot.engagementRate.toFixed(2)}%`} label={snapshot ? "latest Instagram sync" : "connect Instagram to collect"} icon={<Activity className="h-5 w-5" />} />
            <StatCard title="Average likes" value={snapshot?.averageLikes?.toLocaleString() ?? "Unavailable"} label={snapshot ? "latest Instagram sync" : "connect Instagram to collect"} icon={<Heart className="h-5 w-5" />} />
            <StatCard title="Total reach" value={snapshot?.totalReach?.toLocaleString() ?? "Unavailable"} label={snapshot ? "latest Instagram sync" : "connect Instagram to collect"} icon={<Eye className="h-5 w-5" />} />
          </div>
          {profile.socialAccounts.length > 0 && <PerformanceChart range="30d" />}
          <p className="text-xs text-[var(--color-muted)]">
            {snapshot
              ? `Latest Instagram snapshot: ${new Date(snapshot.recordedAt).toLocaleDateString()}.`
              : "Historical charts appear after metric snapshots have been recorded."}
          </p>
        </>
      )}
    </div>
  );
}
