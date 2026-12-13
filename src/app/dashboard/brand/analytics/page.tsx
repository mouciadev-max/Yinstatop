"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock, CreditCard, TrendingUp, Users } from "lucide-react";
import { formatINR } from "@/lib/utils/format";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import ChartContainer from "@/components/shared/ChartContainer";
import LoadingSkeleton from "@/components/shared/LoadingSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import { motion } from "framer-motion";

interface AnalyticsStats {
  totalCampaigns: number;
  activeCampaigns: number;
  totalApplications: number;
  totalCollaborations: number;
  totalBudget: number;
  totalReach: number;
  totalImpressions: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalSaves: number;
  totalSpend: number;
}

interface ChartDataPoint {
  date: string;
  reach: number;
  impressions: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  spend: number;
}

export default function AnalyticsPage() {
  const [stats, setStats] = useState<AnalyticsStats | null>(null);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dateRange, setDateRange] = useState("30d");

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/brand/analytics?days=${dateRange.replace("d", "")}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Unable to load analytics.");
      const data = await res.json();
      setStats(data.stats);
      setChartData(data.chartData ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [dateRange]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchAnalytics();
  }, [fetchAnalytics]);

  const formatNumber = (num: number) =>
    new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(num);

  if (loading) {
    return (
      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader eyebrow="Brand workspace" title="Analytics & Reports" subtitle="Track campaign performance and creator partnerships." />
        <LoadingSkeleton variant="card" count={8} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader eyebrow="Brand workspace" title="Analytics & Reports" subtitle="Track campaign performance and creator partnerships." />
        <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-error)]/10 p-8 text-center">
          <p className="font-semibold text-[var(--color-ink)]">{error}</p>
          <button
            onClick={() => void fetchAnalytics()}
            className="mt-4 inline-flex items-center gap-2 rounded-pill border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent-soft)]"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader eyebrow="Brand workspace" title="Analytics & Reports" subtitle="Track campaign performance and creator partnerships." action={
        <div className="flex items-center gap-2">
          <span className="text-xs font-display font-semibold text-[var(--color-muted)]">Range</span>
          <div className="flex gap-1">
            {["7d", "30d", "90d"].map((d) => (
              <button
                key={d}
                aria-pressed={dateRange === d}
                onClick={() => setDateRange(d)}
                className={`rounded-card border px-2 py-1 text-xs font-display font-medium transition-colors ${
                  dateRange === d
                    ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]"
                    : "border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      } />

      {!stats ? (
        <EmptyState icon={<Clock className="h-6 w-6" aria-hidden="true" />} title="No analytics data" description="Create and run campaigns to see performance metrics here." />
      ) : (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Total Campaigns" value={stats.totalCampaigns} icon={<Users className="h-5 w-5" />} />
            <StatCard title="Active Campaigns" value={stats.activeCampaigns} icon={<TrendingUp className="h-5 w-5" />} />
            <StatCard title="Applications" value={stats.totalApplications} icon={<Users className="h-5 w-5" />} />
            <StatCard title="Collaborations" value={stats.totalCollaborations} icon={<Users className="h-5 w-5" />} />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 shadow-sm">
              <p className="text-xs font-display font-semibold text-[var(--color-muted)]">Total Budget</p>
              <p className="text-2xl font-display font-extrabold text-[var(--color-ink)]">{formatINR(stats.totalBudget)}</p>
            </div>
            <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 shadow-sm">
              <p className="text-xs font-display font-semibold text-[var(--color-muted)]">Total Spend</p>
              <p className="text-2xl font-display font-extrabold text-[var(--color-ink)]">{formatINR(stats.totalSpend)}</p>
            </div>
            <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 shadow-sm">
              <p className="text-xs font-display font-semibold text-[var(--color-muted)]">Total Reach</p>
              <p className="text-2xl font-display font-extrabold text-[var(--color-ink)]">{formatNumber(stats.totalReach)}</p>
            </div>
            <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 shadow-sm">
              <p className="text-xs font-display font-semibold text-[var(--color-muted)]">Total Engagement</p>
              <p className="text-2xl font-display font-extrabold text-[var(--color-ink)]">
                {formatNumber(stats.totalLikes + stats.totalComments + stats.totalShares + stats.totalSaves)}
              </p>
            </div>
          </div>

          <ChartContainer title="Performance over time" description={`Historical snapshots for the last ${dateRange.replace("d", " days")}.`}>
            {chartData.length === 0 ? <EmptyState icon={<Clock className="h-6 w-6" aria-hidden="true" />} title="No snapshots in this range" description="Historical performance appears here after metric snapshots are recorded." /> : (
              <motion.div key={`${dateRange}-${chartData.length}`} initial={false} animate={{ opacity: 1, y: 0 }} className="grid min-h-48 grid-cols-2 items-end gap-2 overflow-x-auto pb-2 sm:grid-cols-4 lg:grid-cols-6">
                {chartData.map((point) => <div key={point.date} className="flex min-w-12 flex-col items-center gap-2"><div title={`${point.reach.toLocaleString()} reach`} className="w-7 rounded-t-md bg-[var(--color-accent)]/75" style={{ height: `${Math.max(8, Math.min(160, (point.reach / Math.max(1, ...chartData.map((row) => row.reach))) * 160))}px` }} /><time dateTime={point.date} className="text-[10px] text-[var(--color-muted)]">{new Date(`${point.date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</time></div>)}
              </motion.div>
            )}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-3 border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-display font-semibold text-[var(--color-muted)]">Reach</p>
                <p className="text-sm font-bold text-[var(--color-ink)]">{formatNumber(stats.totalReach)}</p>
              </div>
              <div className="p-3 border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-display font-semibold text-[var(--color-muted)]">Impressions</p>
                <p className="text-sm font-bold text-[var(--color-ink)]">{formatNumber(stats.totalImpressions)}</p>
              </div>
              <div className="p-3 border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-display font-semibold text-[var(--color-muted)]">Likes</p>
                <p className="text-sm font-bold text-[var(--color-ink)]">{formatNumber(stats.totalLikes)}</p>
              </div>
              <div className="p-3 border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-display font-semibold text-[var(--color-muted)]">Comments</p>
                <p className="text-sm font-bold text-[var(--color-ink)]">{formatNumber(stats.totalComments)}</p>
              </div>
            </div>
          </ChartContainer>

          <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm">
            <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Export Report</h2>
            <p className="text-sm text-[var(--color-muted)] mb-4">
              Download your campaign performance report as CSV or PDF.
            </p>
            <div className="flex gap-3">
              <a
                href={`data:text/csv;charset=utf-8,${encodeURIComponent(["date,reach,impressions,likes,comments,shares,saves,spend", ...chartData.map((row) => [row.date, row.reach, row.impressions, row.likes, row.comments, row.shares, row.saves, row.spend].join(","))].join("\n"))}`}
                download="yinstatop-brand-analytics.csv"
                className="flex-1 border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 py-2.5 text-sm font-display font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-paper-2)]"
              >
                <CreditCard className="w-4 h-4 mr-2 text-[var(--color-accent)]" />
                Download CSV
              </a>
              <button disabled title="PDF export is not available yet" className="flex-1 cursor-not-allowed border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2.5 text-sm font-display font-semibold text-[var(--color-muted)]">
                <TrendingUp className="w-4 h-4 mr-2 text-[var(--color-accent)]" />
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
