"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Snapshot = {
  recordedAt: string;
  followers: number | null;
  following: number | null;
  mediaCount: number | null;
  engagementRate: number | null;
  averageLikes: number | null;
  averageComments: number | null;
  reach: number | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  totalInteractions: number | null;
};

type Media = {
  id: string;
  mediaType: string | null;
  caption: string | null;
  permalink: string | null;
  publishedAt: string | null;
  likes: number | null;
  comments: number | null;
  reach: number | null;
  views: number | null;
  shares: number | null;
  saves: number | null;
  totalInteractions: number | null;
};

type Payload = {
  available: boolean;
  snapshots: Snapshot[];
  topContent: Media[];
  rankingHistory: { calculatedAt: string; overallScore: number; position: number | null }[];
};

export default function CreatorInstagramAnalytics() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 12_000);

    fetch(`/api/instagram/insights?days=${days}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) {
          throw new Error(body.error ?? "Analytics are temporarily unavailable.");
        }
        return body as Payload;
      })
      .then((payload) => {
        if (active) setData(payload);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(
          timedOut
            ? "Instagram analytics are taking longer than expected. Retry in a moment."
            : cause instanceof Error && cause.name !== "AbortError"
              ? cause.message
              : "Instagram analytics are temporarily unavailable. Retry in a moment."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [days, retry]);

  const latestSnapshot = data?.snapshots[data.snapshots.length - 1] ?? null;
  const profileCards: Array<[string, number | null]> = latestSnapshot ? [
    ["Followers", latestSnapshot.followers],
    ["Following", latestSnapshot.following],
    ["Media", latestSnapshot.mediaCount],
  ] : [];
  const accountInsights: Array<[string, number | null]> = latestSnapshot ? [
    ["Reach · daily", latestSnapshot.reach],
    ["Views · daily", latestSnapshot.views],
    ["Shares · daily", latestSnapshot.shares],
    ["Saves · daily", latestSnapshot.saves],
    ["Interactions · daily", latestSnapshot.totalInteractions],
  ] : [];
  const mediaTotals: Array<[string, number | null]> = latestSnapshot ? [
    ["Likes · synced media", latestSnapshot.likes],
    ["Comments · synced media", latestSnapshot.comments],
  ] : [];

  return (
    <section
      aria-busy={loading}
      className="space-y-4 rounded-2xl border border-[var(--color-rule)] bg-[var(--color-paper)] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-[var(--color-ink)]">Instagram performance</h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Synced snapshots and media insights from your connected account.
          </p>
        </div>
        <select
          aria-label="Analytics range"
          value={days}
          onChange={(event) => {
            setLoading(true);
            setError("");
            setDays(Number(event.target.value));
          }}
          className="rounded-lg border border-[var(--color-rule)] bg-white px-3 py-2 text-sm"
        >
          <option value={7}>7 days</option>
          <option value={30}>30 days</option>
          <option value={90}>90 days</option>
        </select>
      </div>

      {!loading && !error && data?.available && latestSnapshot && (
        <div className="space-y-4" aria-label="Latest synchronized Instagram metrics">
          <MetricGroup title="Profile" metrics={profileCards} />
          <MetricGroup title="Account Insights · daily reporting period" metrics={accountInsights} />
          <MetricGroup title="Media totals · lifetime values for synced posts" metrics={mediaTotals} />
          <p className="text-xs text-[var(--color-muted)]">
            Snapshot from {new Date(latestSnapshot.recordedAt).toLocaleString()}. Account Insights use Meta&apos;s daily reporting period. Media metrics below are lifetime values per post; likes and comments here total the media returned by the latest sync, not account-level Insights. Zero is shown only when Meta returned zero; unavailable means Meta did not return that metric. Media reach is not added together to estimate unique account reach.
          </p>
        </div>
      )}

      {loading ? (
        <div
          role="status"
          aria-label="Loading Instagram analytics"
          className="h-48 animate-pulse rounded-xl bg-[var(--color-paper-2)] motion-reduce:animate-none"
        />
      ) : error ? (
        <div role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError("");
              setRetry((value) => value + 1);
            }}
            className="mt-3 rounded-lg border border-amber-300 px-3 py-1.5 font-semibold hover:bg-amber-100"
          >
            Retry
          </button>
        </div>
      ) : !data?.available ? (
        <p className="rounded-xl bg-white p-5 text-sm text-[var(--color-muted)]">
          Connect Instagram and sync data to start collecting analytics. Historical trends need multiple daily syncs.
        </p>
      ) : (
        <>
          {data.snapshots.length < 2 ? (
            <p className="flex min-h-48 items-center justify-center rounded-xl bg-white p-5 text-center text-sm text-[var(--color-muted)]">
              Trend charts appear after at least two synchronized snapshots. The available snapshot and content metrics are shown below.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.snapshots}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="recordedAt" tickFormatter={(value) => new Date(value).toLocaleDateString()} />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip labelFormatter={(value) => new Date(String(value)).toLocaleString()} />
                  <Line yAxisId="left" type="monotone" dataKey="followers" name="Followers" stroke="#7545ED" connectNulls={false} />
                  <Line yAxisId="right" type="monotone" dataKey="reach" name="Reach" stroke="#ec4899" connectNulls={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          <div>
          <h3 className="font-semibold">Recent content · lifetime media performance</h3>
            {data.topContent.length ? (
              <ul className="mt-2 divide-y divide-[var(--color-rule)]">
                {data.topContent.map((post) => (
                  <li key={post.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate">{post.caption || post.mediaType || "Instagram media"}</p>
                      <p className="text-xs text-[var(--color-muted)]">
                        {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString() : "Publication date unavailable"}
                      </p>
                      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--color-muted)]">
                        {([["Likes", post.likes], ["Comments", post.comments], ["Reach", post.reach], ["Views", post.views], ["Shares", post.shares], ["Saves", post.saves]] as Array<[string, number | null]>).map(([label, value]) => (
                          <span key={label}>{label}: {value == null ? "Unavailable" : value.toLocaleString()}</span>
                        ))}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs">
                      {post.totalInteractions == null ? "—" : `${post.totalInteractions.toLocaleString()} interactions`}
                    </span>
                    {post.permalink && (
                      <a href={post.permalink} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[var(--color-accent)]">
                        View
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-[var(--color-muted)]">No Instagram media was published in the selected {days}-day period. Synced media outside this date range is not shown here.</p>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function MetricGroup({ title, metrics }: { title: string; metrics: Array<[string, number | null]> }) {
  return <div>
    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">{title}</h3>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {metrics.map(([label, value]) => <div key={label} className="rounded-xl bg-white p-3">
        <p className="text-xs text-[var(--color-muted)]">{label}</p>
        <p className="mt-1 text-lg font-semibold text-[var(--color-ink)]">{value == null ? "Unavailable" : value.toLocaleString()}</p>
      </div>)}
    </div>
  </div>;
}
