"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import SafeAvatar from "@/components/shared/SafeAvatar";
import { Trophy, Search as SearchIcon } from "lucide-react";
import type { CreatorRankingsResponse } from "@/types/creator";

const SORTS = [
  { value: "overall", label: "Overall Ranking" },
  { value: "followers", label: "Most Followers" },
  { value: "engagement", label: "Highest Engagement" },
  { value: "growth", label: "Fastest Growing" },
  { value: "reach", label: "Highest Reach" },
  { value: "views", label: "Most Views" },
] as const;

const NICHES = [
  "All",
  "Fashion",
  "Lifestyle",
  "Technology",
  "Gaming",
  "Fitness",
  "Food",
  "Travel",
] as const;

const DEFAULT_LIMIT = 10;
const REQUEST_TIMEOUT_MS = 30000;
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

function formatFollowers(count: number | null): string {
  if (count == null) return "Unavailable";
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(count);
}

function SkeletonRow() {
  return (
    <div className="flex h-14 items-center gap-4 rounded-2xl border border-[#e9e5ee] bg-white p-4 animate-pulse">
      <div className="h-10 w-10 shrink-0 rounded-full bg-[#F5F0FF]" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-4 w-3/4 rounded bg-[#F5F0FF]" />
        <div className="h-3 w-1/2 rounded bg-[#F5F0FF]" />
      </div>
      <div className="flex-1 flex justify-end">
        <div className="h-4 w-24 rounded bg-[#F5F0FF]" />
        <div className="mt-2 h-3 w-16 rounded bg-[#F5F0FF]" />
      </div>
    </div>
  );
}

function rankBadge(rank: number | null): string {
  if (rank === 1) return "bg-amber-100 text-amber-700 border-amber-200";
  if (rank === 2) return "bg-slate-100 text-slate-600 border-slate-200";
  if (rank === 3) return "bg-orange-100 text-orange-700 border-orange-200";
  return "bg-[#F5F0FF] text-[#7545ED] border-[#e9e5ee]";
}

function fetchWithTimeoutAndRetry(
  url: string,
  retriesLeft: number = MAX_RETRIES,
  signal: AbortSignal
): Promise<Response> {
  const attempt = async (): Promise<Response> => {
    let remainingRetries = retriesLeft;

    while (true) {
      if (signal.aborted) {
        throw new DOMException("The rankings request was cancelled.", "AbortError");
      }

      const requestController = new AbortController();
      const abortRequest = () => requestController.abort();
      signal.addEventListener("abort", abortRequest, { once: true });

      let timedOut = false;
      const timeoutId = setTimeout(() => {
        timedOut = true;
        requestController.abort();
      }, REQUEST_TIMEOUT_MS);

      try {
        return await fetch(url, {
          headers: { Accept: "application/json" },
          cache: "no-store",
          signal: requestController.signal,
        });
      } catch (error) {
        if (signal.aborted) throw error;
        if (remainingRetries <= 0) {
          if (timedOut) {
            throw new Error("Request timed out. Please check your connection and try again.");
          }
          throw error;
        }
        remainingRetries -= 1;
      } finally {
        clearTimeout(timeoutId);
        signal.removeEventListener("abort", abortRequest);
      }

      if (signal.aborted) {
        throw new DOMException("The rankings request was cancelled.", "AbortError");
      }
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  };

  return attempt();
}

export default function CreatorRankingsPage() {
  const [sort, setSort] = useState<typeof SORTS[number]["value"]>("overall");
  const [niche, setNiche] = useState<typeof NICHES[number]>("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(DEFAULT_LIMIT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<CreatorRankingsResponse | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const dataRef = useRef<CreatorRankingsResponse | null>(null);

  const cancelPendingRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  const fetchRankings = useCallback(async (isRefresh: boolean = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setLoading(true);
    }
    setError("");

    cancelPendingRequest();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const params = new URLSearchParams({
        sort,
        niche,
        page: String(page),
        limit: String(limit),
      });
      if (search) params.set("search", search);

      const res = await fetchWithTimeoutAndRetry(
        `/api/creators/rankings?${params.toString()}`,
        MAX_RETRIES,
        controller.signal
      );

      if (!res.ok) {
        throw new Error(`Server error (${res.status}). Please try again.`);
      }

      const result = (await res.json()) as CreatorRankingsResponse;
      dataRef.current = result;
      setData(result);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return; // request was cancelled

      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong while loading rankings.";

      // If we have cached data, keep it and show a non-blocking warning
      if (dataRef.current) {
        setError(`Using cached data. ${message}`);
      } else {
        setError(message);
        setData(null);
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [sort, niche, search, page, limit, cancelPendingRequest]);

  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => void fetchRankings(),
      search.trim() ? 250 : 0
    );
    return () => {
      window.clearTimeout(timeoutId);
      cancelPendingRequest();
    };
  }, [fetchRankings, search, cancelPendingRequest]);

  useEffect(() => {
    return () => cancelPendingRequest();
  }, [cancelPendingRequest]);

  const creators = useMemo(() => data?.creators ?? [], [data]);
  const pagination = useMemo(() => data?.pagination ?? { page: 1, limit: DEFAULT_LIMIT, total: 0, totalPages: 0, hasNext: false, hasPrev: false }, [data]);

  const renderPageContent = () => {
    if (loading && !data) {
      return (
        <div className="px-6 py-8 lg:px-8">
          <div className="space-y-8">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#171326] mb-2 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#7545ED]" />
                Creator Rankings
              </h1>
              <p className="text-sm text-[#777187]">
                Discover top creators on Yinstatop and explore their performance.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonRow key={i} />
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (error && !data) {
      return (
        <div className="px-6 py-8 lg:px-8">
          <div className="space-y-8">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#171326] mb-2 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#7545ED]" />
                Creator Rankings
              </h1>
              <p className="text-sm text-[#777187]">
                Discover top creators on Yinstatop and explore their performance.
              </p>
            </div>
            <div className="rounded-2xl border border-red-100 bg-white p-8 text-center">
              <p className="font-semibold text-[#171326]">We couldn&apos;t load rankings.</p>
              <p className="mt-2 text-sm text-[#777187]">{error}</p>
              <button
                onClick={() => void fetchRankings(true)}
                className="mt-5 rounded-xl bg-[#7545ED] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#6535DD]"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (creators.length === 0) {
      return (
        <div className="px-6 py-8 lg:px-8">
          <div className="space-y-8">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#171326] mb-2 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#7545ED]" />
                Creator Rankings
              </h1>
              <p className="text-sm text-[#777187]">
                Discover top creators on Yinstatop and explore their performance.
              </p>
            </div>
            <div className="rounded-2xl border border-[#e9e5ee] bg-white p-10 text-center">
              <p className="font-semibold text-[#171326]">{data?.rankingPending ? "Building a comparable Creator cohort" : "No creators found"}</p>
              <p className="mt-2 text-sm text-[#777187]">
                {data?.rankingMessage ?? "Try adjusting your search, niche, or ranking criteria."}
              </p>
              <button
                onClick={() => { setSearch(""); setNiche("All"); setPage(1); }}
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#e9e5ee] bg-[#F5F0FF] px-4 py-2 text-xs font-semibold text-[#7545ED] transition hover:bg-[#7545ED]/10"
              >
                Reset filters
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="px-6 py-8 lg:px-8">
        <div className="space-y-8">
          {/* Page heading */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#171326] flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#7545ED]" />
                Creator Rankings
              </h1>
              <p className="mt-1 text-sm text-[#777187]">
                Discover top creators on Yinstatop and explore their performance.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/dashboard/creator/discover-campaigns"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e9e5ee] bg-white px-4 py-2.5 text-sm font-semibold text-[#7545ED] shadow-sm transition hover:bg-[#F5F0FF] hover:border-purple-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200"
              >
                Explore Campaigns
              </Link>
              <Link
                href="/dashboard/creator/profile"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#7545ED] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-purple-200 transition hover:bg-[#6535DD] hover:shadow-purple-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
              >
                View Profile
              </Link>
            </div>
          </div>

          {/* Controls: Sort + Niche + Search */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-4 mb-6">
            <div className="lg:col-span-2">
              <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-[#898397]">
                Ranking by
              </label>
              <div className="flex flex-wrap gap-2">
                {SORTS.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => { setSort(s.value); setPage(1); }}
                    aria-pressed={sort === s.value}
                    className={`rounded-xl border px-4 py-2 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7545ED] ${
                      sort === s.value
                        ? "border-[#7545ED] bg-[#7545ED] text-white"
                        : "border-[#e9e5ee] bg-white text-[#625B73] hover:border-purple-300 hover:text-[#7545ED]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="lg:col-span-2">
              <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-[#898397]">
                Niche
              </label>
              <div className="flex flex-wrap gap-2">
                {NICHES.map((n) => (
                  <button
                    key={n}
                    onClick={() => { setNiche(n); setPage(1); }}
                    aria-pressed={niche === n}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7545ED] ${
                      niche === n
                        ? "border-[#7545ED] bg-[#7545ED] text-white"
                        : "border-[#e9e5ee] bg-white text-[#625B73] hover:border-purple-300 hover:text-[#7545ED]"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="lg:col-span-2 flex flex-col">
              <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-[#898397]">
                Search
              </label>
              <div className="relative flex items-center w-full">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#898397]" />
                <input
                  ref={searchInputRef}
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  onKeyDown={(e) => e.key === "Enter" && void fetchRankings(true)}
                  placeholder="Search creators, campaigns, or niches..."
                  className="w-full h-10 pl-9 pr-10 rounded-xl border border-[#e9e5ee] bg-[#F5F0FF] text-sm text-[#171326] outline-none focus:border-[#7545ED] focus:ring-1 focus:ring-[#7545ED] transition-all placeholder:text-[#A89EB8]"
                />
                <button
                  onClick={() => void fetchRankings(true)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl bg-[#7545ED] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#6535DD]"
                >
                  Go
                </button>
              </div>
            </div>
          </div>

          {/* Ranking list */}
          {data?.rankingMessage && (
            <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {data.rankingMessage}
            </div>
          )}
          <div className="rounded-2xl border border-[#e9e5ee] bg-white shadow-sm overflow-hidden">
            <table className="w-full text-left border-b border-[#e9e5ee]">
              <colgroup>
                <col className="w-[80px]" />
                <col className="w-[280px]" />
                <col className="w-[140px]" />
                <col className="w-[160px]" />
                <col className="w-[140px]" />
                <col className="w-[120px]" />
                <col className="w-auto" />
              </colgroup>
              <thead>
                <tr className="bg-[#F5F0FF]">
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-[#898397]">Rank</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-[#898397]">Creator</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-[#898397]">Niche</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-right">Followers</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-right">{sort === "reach" ? "Reach" : sort === "views" ? "Views" : "Engagement"}</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-right">Growth</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9e5ee]">
                {creators.map((creator) => (
                  <tr key={creator.id} className="hover:bg-[#F5F0FF] transition-colors">
                    <td className="px-6 py-4">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold border ${rankBadge(creator.rank)}`}>
                        {creator.rank === null ? "—" : creator.rankingState === "PROVISIONAL" ? "~1" : `#${creator.rank}`}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        href={`/dashboard/creator/profile/${creator.username}`}
                        className="block"
                      >
                        <div className="flex items-center gap-3">
                          <SafeAvatar
                            src={creator.profileImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(creator.name)}&background=F5F0FF&color=7545ED`}
                            alt={creator.name}
                            width={36}
                            height={36}
                            className="h-9 w-9 rounded-full bg-[#F5F0FF] object-cover border border-[#e9e5ee]"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#171326] truncate">{creator.name}</p>
                            <p className="text-xs text-[#777187] truncate">@{creator.username}</p>
                          </div>
                          {creator.isVerified && (
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#7545ED] text-[10px] font-bold text-white">
                              ✓
                            </span>
                          )}
                        </div>
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-medium text-[#7545ED]">
                        {creator.niche}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="text-sm font-semibold text-[#171326]">{formatFollowers(creator.followers)}</span>
                      <span className="block text-[10px] text-[#898397]">{creator.metricsUpdatedAt ? (creator.metricsFresh ? "Recent snapshot" : `Stale · ${new Date(creator.metricsUpdatedAt).toLocaleDateString()}`) : "No snapshot"}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className={`text-sm font-semibold ${(creator.engagementRate ?? 0) >= 4 ? "text-[#16A36A]" : "text-[#777187]"}`}>
                        {sort === "reach" ? (creator.reach == null ? "Unavailable" : creator.reach.toLocaleString()) : sort === "views" ? (creator.views == null ? "Unavailable" : creator.views.toLocaleString()) : creator.engagementRate == null ? "Unavailable" : `${creator.engagementRate.toFixed(2)}%`}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {creator.growthPercentage !== undefined && creator.growthPercentage !== null ? (
                        <span className={`text-sm font-semibold ${creator.growthPercentage >= 0 ? "text-[#16A36A]" : "text-red-600"}`}>
                          {creator.growthPercentage >= 0 ? "↗" : "↘"} {Math.abs(creator.growthPercentage).toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-sm text-[#898397]">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/dashboard/creator/profile/${creator.username}`}
                        className="text-xs font-semibold text-[#7545ED] hover:underline"
                      >
                        View profile
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="mt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-sm text-[#777187]">
              Showing {creators.length} of {pagination.total} creators
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { if (pagination.hasPrev) setPage(p => p - 1); }}
                disabled={!pagination.hasPrev || isRefreshing}
                className="rounded-xl border border-[#e9e5ee] bg-white px-3.5 py-2 text-sm text-[#777187] disabled:opacity-50 disabled:cursor-not-allowed transition hover:bg-[#F5F0FF]"
              >
                Prev
              </button>
              <span className="text-sm text-[#171326]">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                onClick={() => { if (pagination.hasNext) setPage(p => p + 1); }}
                disabled={!pagination.hasNext || isRefreshing}
                className="rounded-xl border border-[#e9e5ee] bg-white px-3.5 py-2 text-sm text-[#777187] disabled:opacity-50 disabled:cursor-not-allowed transition hover:bg-[#F5F0FF]"
              >
                Next
              </button>
            </div>
            {isRefreshing && (
              <span className="text-xs text-[#7545ED] font-medium animate-pulse">
                Refreshing…
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return <>{renderPageContent()}</>;
}
