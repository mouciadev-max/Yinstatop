"use client";

import { useEffect, useMemo, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import ChartContainer from "@/components/shared/ChartContainer";
import LoadingSkeleton from "@/components/shared/LoadingSkeleton";
import Tabs from "@/components/shared/Tabs";

interface MetricSnapshot {
  followers: number | null;
  engagementRate: number | null;
  averageLikes: number | null;
  averageComments: number | null;
  totalReach: number | null;
  recordedAt: string;
}

interface PerformanceChartProps {
  range: "7d" | "30d" | "90d";
  className?: string;
}

const DATE_OPTIONS = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
];

export default function PerformanceChart({ range, className }: PerformanceChartProps) {
  const [data, setData] = useState<MetricSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [activeRange, setActiveRange] = useState(range);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    const timeout = setTimeout(() => {
      controller.abort();
    }, 12_000);
    async function load() {
      try {
        setLoading(true);
        setError(false);
        const res = await fetch("/api/creators/metrics/history", {
          headers: { Accept: "application/json" },
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Failed to load metrics");
        const json = await res.json();
        if (!cancelled) setData(json.snapshots ?? []);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [retry]);

  const points = useMemo(() => {
    const days = Number.parseInt(activeRange, 10);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return data.filter((point) => new Date(point.recordedAt) >= cutoff);
  }, [activeRange, data]);

  if (loading) {
    return (
      <div className={className}>
        <ChartContainer title="Performance overview" description="Creator performance recorded over time.">
          <LoadingSkeleton variant="chart" />
        </ChartContainer>
      </div>
    );
  }

  return (
    <div className={className}>
      <ChartContainer
        title="Performance overview"
        description="Follower and engagement snapshots recorded for your profile."
        action={<Tabs label="Performance period" value={activeRange} onChange={(value) => setActiveRange(value as "7d" | "30d" | "90d")} options={DATE_OPTIONS} />}
      >
      {error ? (
        <div role="alert" className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 text-center text-sm text-[var(--color-muted)]">
          <p>Performance history could not be loaded. Your latest Instagram metrics remain available elsewhere on this page.</p>
          <button type="button" onClick={() => { setLoading(true); setRetry((value) => value + 1); }} className="rounded-lg border border-[var(--color-rule)] bg-white px-3 py-1.5 font-semibold text-[var(--color-ink)]">Retry chart</button>
        </div>
      ) : points.length < 2 ? (
        <p className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 text-center text-sm text-[var(--color-muted)]">
          {points.length === 0
            ? `No performance snapshots are available for the last ${activeRange.slice(0, -1)} days.`
            : "A trend chart will appear after another snapshot is collected in this period."}
        </p>
      ) : <div className="h-64 w-full" aria-label="Follower and engagement performance chart">
        <ResponsiveContainer width="100%" height={260}>
          <LineChart
            data={points}
            margin={{ top: 20, right: 20, bottom: 20, left: 0 }}
          >
            <defs>
              <linearGradient id="colorFollowers" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-accent)" stopOpacity="0.5" />
                <stop offset="95%" stopColor="var(--color-accent)" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="colorEngagement" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-accent-soft)" stopOpacity="0.5" />
                <stop offset="95%" stopColor="var(--color-accent-soft)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-rule)" vertical={false} />
            <XAxis
              dataKey="recordedAt"
              tick={{ fontSize: 11, fill: "var(--color-muted)" }}
              tickMargin={8}
              tickFormatter={(value: string) =>
                new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" })
              }
            />
            <YAxis tick={{ fontSize: 11, fill: "var(--color-muted)" }} tickMargin={8} />
            <Tooltip
              cursor={{ strokeDasharray: "3 3" }}
              contentStyle={{
                backgroundColor: "var(--color-paper)",
                border: "1px solid var(--color-rule)",
                borderRadius: "16px",
                padding: "8px 12px",
                boxShadow: "var(--shadow-card)",
              }}
              itemStyle={{ color: "var(--color-ink)", fontSize: 12, fontWeight: 600 }}
              labelStyle={{ color: "var(--color-muted)", fontSize: 11, fontWeight: 600 }}
            />
            <Legend verticalAlign="top" align="right" height={36} />
            <Line
              type="monotone"
              dataKey="followers"
              stroke="var(--color-accent)"
              strokeWidth={3}
              dot={{ fill: "var(--color-accent)", strokeWidth: 2, stroke: "var(--color-paper)" }}
              activeDot={{ r: 5, strokeWidth: 3, stroke: "var(--color-accent)" }}
              name="Followers"
            />
            <Line
              type="monotone"
              dataKey="engagementRate"
              stroke="var(--color-accent-soft)"
              strokeWidth={3}
              dot={{ fill: "var(--color-accent-soft)", strokeWidth: 2, stroke: "var(--color-paper)" }}
              activeDot={{ r: 5, strokeWidth: 3, stroke: "var(--color-accent-soft)" }}
              name="Engagement Rate"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>}
      </ChartContainer>
    </div>
  );
}
