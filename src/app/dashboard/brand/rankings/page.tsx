"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import SafeAvatar from "@/components/shared/SafeAvatar";
import { useRouter } from "next/navigation";
import {
  Trophy,
  Search as SearchIcon,
  Mail,
  Users,
  ArrowRight,
  Plus,
  Clock,
  ChevronRight,
} from "lucide-react";
import type { CreatorRankingsResponse } from "@/types/creator";

const SORTS = [
  { value: "overall", label: "Overall Ranking" },
  { value: "followers", label: "Most Followers" },
  { value: "engagement", label: "Highest Engagement" },
  { value: "growth", label: "Fastest Growing" },
  { value: "popularity", label: "Most Popular" },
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
  "Beauty",
  "Education",
  "Entertainment",
  "Finance",
  "Photography",
  "Health",
] as const;

const DEFAULT_LIMIT = 10;
const REQUEST_TIMEOUT_MS = 15000;
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

function formatFollowers(count: number | null): string {
  if (count == null) return "Unavailable";
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(count);
}

function SkeletonRow() {
  return (
    <div className="flex h-14 items-center gap-4 rounded-2xl border border-[var(--color-rule)] bg-white p-4 animate-pulse motion-reduce:animate-none">
      <div className="h-10 w-10 shrink-0 rounded-full bg-[var(--color-paper-2)]" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-4 w-3/4 rounded bg-[var(--color-paper-2)]" />
        <div className="h-3 w-1/2 rounded bg-[var(--color-paper-2)]" />
      </div>
      <div className="flex-1 flex justify-end">
        <div className="h-4 w-24 rounded bg-[var(--color-paper-2)]" />
        <div className="mt-2 h-3 w-16 rounded bg-[var(--color-paper-2)]" />
      </div>
    </div>
  );
}

function rankBadge(rank: number | null): string {
  if (rank === 1) return "bg-amber-100 text-amber-700 border-amber-200";
  if (rank === 2) return "bg-slate-100 text-slate-600 border-slate-200";
  if (rank === 3) return "bg-orange-100 text-orange-700 border-orange-200";
  return "bg-[var(--color-paper-2)] text-[var(--color-accent)] border-[var(--color-rule)]";
}

function fetchWithTimeoutAndRetry(
  url: string,
  retriesLeft: number = MAX_RETRIES,
  abortController: AbortController
): Promise<Response> {
  const timeoutId = setTimeout(() => abortController.abort(), REQUEST_TIMEOUT_MS);

  return fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: abortController.signal,
  })
    .then((res) => {
      clearTimeout(timeoutId);
      return res;
    })
    .catch((err) => {
      clearTimeout(timeoutId);
      if (err.name === "AbortError") {
        throw new Error("Request timed out. Please check your connection.");
      }
      if (retriesLeft > 0) {
        return new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS)).then(() =>
          fetchWithTimeoutAndRetry(url, retriesLeft - 1, abortController)
        );
      }
      throw err;
    });
}

interface InviteModalProps {
  open: boolean;
  onClose: () => void;
  creator: {
    id: string;
    username: string;
    displayName?: string | null;
    avatarUrl?: string | null;
  };
  onInviteSent: () => void;
}

function InviteModal({ open, onClose, creator, onInviteSent }: InviteModalProps) {
  const [campaigns, setCampaigns] = useState<{ id: string; title: string }[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      fetch("/api/brand/campaigns?status=PUBLISHED&limit=50", {
        headers: { Accept: "application/json" },
        cache: "no-store",
      })
        .then((res) => res.json())
        .then((data) => setCampaigns(data.campaigns ?? []))
        .catch(() => {});
    }
  }, [open]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCampaign) {
      setError("Please select a campaign.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/brand/campaign-invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: selectedCampaign,
          creatorId: creator.id,
          message: message.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Unable to send invitation.");
      }
      onInviteSent();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send invitation.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/40 " onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-[var(--color-rule)] bg-white shadow-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-[var(--color-ink)]">Invite to Campaign</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)] transition-colors"
          >
            <ChevronRight className="w-4 h-4 rotate-180" />
          </button>
        </div>
        <div className="flex items-center gap-3 mb-6">
          <div className="h-12 w-12 rounded-full bg-[var(--color-paper-2)] flex items-center justify-center text-[var(--color-accent)] font-semibold text-sm">
            {creator.displayName?.charAt(0) || creator.username.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
              {creator.displayName || creator.username}
            </p>
            <p className="text-xs text-[var(--color-muted)] truncate">@{creator.username}</p>
          </div>
        </div>
        {error && (
          <div className="mb-4 rounded-xl border border-[var(--color-error)] bg-[var(--color-error)]/10 p-3">
            <p className="text-sm text-[var(--color-error)]">{error}</p>
          </div>
        )}
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="block mb-2 text-xs font-semibold text-[var(--color-muted)]">
              Select Campaign
            </label>
            <select
              value={selectedCampaign || ""}
              onChange={(e) => setSelectedCampaign(e.target.value || null)}
              className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
              disabled={loading}
            >
              <option value="">Choose a campaign</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            {campaigns.length === 0 && (
              <p className="mt-2 text-xs text-[var(--color-muted)]">
                No active campaigns. Create one first.
              </p>
            )}
          </div>
          <div>
            <label className="block mb-2 text-xs font-semibold text-[var(--color-muted)]">
              Personal Message (optional)
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              className="w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
              placeholder="Add a personal note to this creator..."
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-ink-2)] transition hover:bg-[var(--color-paper-2)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !selectedCampaign}
              className="flex-1 bg-[var(--color-accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[var(--color-accent-deep)] hover:shadow-sm"
            >
              {loading ? "Sending..." : "Send Invitation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function BrandRankingsPage() {
  const [sort, setSort] = useState<typeof SORTS[number]["value"]>("overall");
  const [niche, setNiche] = useState<typeof NICHES[number]>("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(DEFAULT_LIMIT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<CreatorRankingsResponse | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteCreator, setInviteCreator] = useState<{
    id: string;
    username: string;
    displayName?: string | null;
    avatarUrl?: string | null;
  } | null>(null);
  const [savedCreators, setSavedCreators] = useState<Set<string>>(new Set());

  const searchInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const router = useRouter();

  const cancelPendingRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadSaved() {
      try {
        const res = await fetch("/api/brand/saved-creators", {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          setSavedCreators(new Set(data.savedCreators.map((s: { creatorId: string }) => s.creatorId)));
        }
      } catch {
        // Ignore errors
      }
    }
    loadSaved();
    return () => { cancelled = true; };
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
        controller
      );

      if (!res.ok) {
        throw new Error(`Server error (${res.status}). Please try again.`);
      }

      const result = (await res.json()) as CreatorRankingsResponse;
      setData(result);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;

      const message =
        err instanceof Error ? err.message : "Something went wrong while loading rankings.";

      if (data) {
        setError(`Using cached data. ${message}`);
      } else {
        setError(message);
        setData(null);
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [sort, niche, search, page, limit, data, cancelPendingRequest]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
    void fetchRankings();
  }, [sort, niche, search, limit, fetchRankings]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchRankings();
  }, [page, fetchRankings]);

  useEffect(() => {
    return () => cancelPendingRequest();
  }, [cancelPendingRequest]);

  const creators = useMemo(() => data?.creators ?? [], [data]);
  const pagination = useMemo(
    () =>
      data?.pagination ?? {
        page: 1,
        limit: DEFAULT_LIMIT,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrev: false,
      },
    [data]
  );

  const isSaved = (creatorId: string) => savedCreators.has(creatorId);

  const toggleSave = async (creatorId: string, currentlySaved: boolean) => {
    if (currentlySaved) {
      try {
        await fetch(`/api/brand/saved-creators?creatorId=${creatorId}`, {
          method: "DELETE",
          headers: { Accept: "application/json" },
        });
        setSavedCreators((prev) => {
          const next = new Set(prev);
          next.delete(creatorId);
          return next;
        });
      } catch {
        // Error handled silently
      }
    } else {
      try {
        const res = await fetch("/api/brand/saved-creators", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ creatorId }),
        });
        if (!res.ok) throw new Error("Unable to save creator.");
        const data = await res.json();
        setSavedCreators((prev) => {
          const next = new Set(prev);
          next.add(data.savedCreator.creatorId);
          return next;
        });
      } catch {
        // Error handled silently
      }
    }
  };

  const handleMessage = (creatorId: string) => {
    router.push(`/dashboard/brand/messages?creatorId=${creatorId}`);
  };

  const handleInvite = (creator: {
    id: string;
    username: string;
    displayName?: string | null;
    avatarUrl?: string | null;
  }) => {
    setInviteCreator(creator);
    setInviteModalOpen(true);
  };

  const handleInviteSent = () => {
    setInviteModalOpen(false);
    setInviteCreator(null);
    void fetchRankings();
  };

  const renderPageContent = () => {
    if (loading && !data) {
      return (
        <div className="px-6 py-8 lg:px-8">
          <div className="space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] mb-2 flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-[var(--color-accent)]" />
                  Creator Rankings
                </h1>
                <p className="text-sm text-[var(--color-muted)]">
                  Discover top creators on Yinstatop and explore their performance.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => { setPage(1); void fetchRankings(); }}
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-accent)] shadow-sm transition disabled:opacity-50 hover:bg-[var(--color-paper-2)] hover:border-[var(--color-rule-2)]"
                >
                  <Clock className="w-4 h-4" />
                  Refresh
                </button>
                <Link
                  href="/dashboard/brand/discover-creators"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-accent)] shadow-sm transition hover:bg-[var(--color-paper-2)] hover:border-[var(--color-rule-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200"
                >
                  <Plus className="w-4 h-4" />
                  Browse Creators
                </Link>
              </div>
            </div>
            <div className="max-w-4xl flex flex-col gap-3">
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
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] mb-2 flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-[var(--color-accent)]" />
                  Creator Rankings
                </h1>
                <p className="text-sm text-[var(--color-muted)]">
                  Discover top creators on Yinstatop and explore their performance.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => { setPage(1); void fetchRankings(); }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-accent)] shadow-sm transition hover:bg-[var(--color-paper-2)] hover:border-[var(--color-rule-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200"
                >
                  <Clock className="w-4 h-4" />
                  Try again
                </button>
                <Link
                  href="/dashboard/brand/discover-creators"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-accent)] shadow-sm transition hover:bg-[var(--color-paper-2)] hover:border-[var(--color-rule-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200"
                >
                  Browse Creators
                </Link>
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--color-error)] bg-white p-8 text-center">
              <p className="font-semibold text-[var(--color-ink)]">We couldn&apos;t load rankings.</p>
              <p className="mt-2 text-sm text-[var(--color-muted)]">{error}</p>
            </div>
          </div>
        </div>
      );
    }

    if (creators.length === 0) {
      return (
        <div className="px-6 py-8 lg:px-8">
          <div className="space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] mb-2 flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-[var(--color-accent)]" />
                  Creator Rankings
                </h1>
                <p className="text-sm text-[var(--color-muted)]">
                  Discover top creators on Yinstatop and explore their performance.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => { setSearch(""); setNiche("All"); setPage(1); void fetchRankings(); }}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent)]/10"
                >
                  Reset filters
                </button>
              </div>
            </div>
            <div className="max-w-md rounded-2xl border border-[var(--color-rule)] bg-white p-10 text-center">
              <p className="font-semibold text-[var(--color-ink)]">No creators found</p>
              <p className="mt-2 text-sm text-[var(--color-muted)]">
                Try adjusting your search, niche, or ranking criteria.
              </p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="px-6 py-8 lg:px-8">
        <div className="space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[var(--color-accent)]" />
                Creator Rankings
              </h1>
              <p className="mt-1 text-sm text-[var(--color-muted)]">
                Discover top creators on Yinstatop and explore their performance.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-ink)] shadow-sm">
                <Users className="w-4 h-4 text-[var(--color-accent)]" />
                <span>{pagination.total} creators</span>
              </div>
              <button
                onClick={() => { setPage(1); void fetchRankings(); }}
                disabled={isRefreshing}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-accent)] shadow-sm transition disabled:opacity-50 hover:bg-[var(--color-paper-2)] hover:border-[var(--color-rule-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200"
              >
                <Clock className="w-4 h-4" />
                Refresh
              </button>
              <Link
                href="/dashboard/brand/discover-creators"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-accent)] shadow-sm transition hover:bg-[var(--color-paper-2)] hover:border-[var(--color-rule-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200"
              >
                <Plus className="w-4 h-4" />
                Browse Creators
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 mb-6">
            <div className="lg:col-span-3">
              <label className="block mb-1.5 text-xs font-semibold text-[var(--color-muted)]">
                Ranking by
              </label>
              <div className="flex flex-wrap gap-2">
                {SORTS.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => setSort(s.value)}
                    aria-pressed={sort === s.value}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] ${
                      sort === s.value
                        ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                        : "border-[var(--color-rule)] bg-white text-[var(--color-ink-2)] hover:border-[var(--color-rule-2)] hover:text-[var(--color-accent)]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="lg:col-span-5">
              <label className="block mb-1.5 text-xs font-semibold text-[var(--color-muted)]">
                Niche
              </label>
              <div className="flex flex-wrap gap-2">
                {NICHES.map((n) => (
                  <button
                    key={n}
                    onClick={() => setNiche(n)}
                    aria-pressed={niche === n}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] ${
                      niche === n
                        ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                        : "border-[var(--color-rule)] bg-white text-[var(--color-ink-2)] hover:border-[var(--color-rule-2)] hover:text-[var(--color-accent)]"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="lg:col-span-4 flex flex-col">
              <label className="block mb-1.5 text-xs font-semibold text-[var(--color-muted)]">
                Search
              </label>
              <div className="relative flex items-center w-full">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-muted)]" />
                <input
                  ref={searchInputRef}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && void fetchRankings()}
                  placeholder="Search creators, campaigns, or niches..."
                  className="w-full h-10 pl-9 pr-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors placeholder:text-[var(--color-muted)]"
                />
                <button
                  onClick={() => void fetchRankings()}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl bg-[var(--color-accent)] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--color-accent-deep)]"
                >
                  Go
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--color-rule)] bg-white shadow-sm overflow-hidden">
            {data?.rankingMessage && (
              <div role="status" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                {data.rankingMessage}
              </div>
            )}
            <table className="w-full text-left border-b border-[var(--color-rule)]">
              <colgroup>
                <col className="w-[70px]" />
                <col className="w-[260px]" />
                <col className="w-[120px]" />
                <col className="w-[120px]" />
                <col className="w-[120px]" />
                <col className="w-[120px]" />
                <col className="w-[120px]" />
                <col className="w-auto" />
              </colgroup>
              <thead>
                <tr className="bg-[var(--color-paper-2)]">
                  <th className="px-6 py-4 text-xs font-semibold text-[var(--color-muted)]">Rank</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[var(--color-muted)]">Creator</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[var(--color-muted)]">Category</th>
                  <th className="px-6 py-4 text-xs font-semibold text-right">Followers</th>
                  <th className="px-6 py-4 text-xs font-semibold text-right">{sort === "reach" ? "Reach" : sort === "views" ? "Views" : "Engagement"}</th>
                  <th className="px-6 py-4 text-xs font-semibold text-right">Avg. Likes</th>
                  <th className="px-6 py-4 text-xs font-semibold text-right">Growth</th>
                  <th className="px-6 py-4 text-xs font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-rule)]">
                {creators.map((creator) => {
                  const saveClass = isSaved(creator.id)
                    ? "bg-[var(--color-accent)] text-white"
                    : "border border-[var(--color-rule)] bg-white text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-accent)]";
                  return (
                    <tr key={creator.id} className="hover:bg-[var(--color-paper-2)] transition-colors">
                      <td className="px-6 py-4">
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold border ${rankBadge(creator.rank)}`}>
                          {creator.rank === null ? "—" : creator.rankingState === "PROVISIONAL" ? "~1" : `#${creator.rank}`}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <Link
                          href={`/dashboard/brand/creators/${creator.username}`}
                          className="block"
                        >
                          <div className="flex items-center gap-3">
                            {creator.profileImage ? (
                              <SafeAvatar
                                src={creator.profileImage}
                                alt={creator.name}
                                width={36}
                                height={36}
                                className="h-9 w-9 rounded-full bg-[var(--color-paper-2)] object-cover border border-[var(--color-rule)]"
                              />
                            ) : (
                              <div className="h-9 w-9 rounded-full bg-[var(--color-paper-2)] flex items-center justify-center text-[var(--color-accent)] font-semibold text-sm border border-[var(--color-rule)]">
                                {creator.name.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[var(--color-ink)] truncate">{creator.name}</p>
                              <p className="text-xs text-[var(--color-muted)] truncate">@{creator.username}</p>
                            </div>
                            {creator.isVerified && (
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent)] text-[10px] font-bold text-white">
                                ✓
                              </span>
                            )}
                          </div>
                        </Link>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-medium text-[var(--color-accent)]">
                          {creator.niche}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm font-semibold text-[var(--color-ink)]">{formatFollowers(creator.followers)}{creator.metricsUpdatedAt ? <small className="block text-[10px] text-[var(--color-muted)]">{creator.metricsFresh ? "Recent snapshot" : "Stale snapshot"}</small> : null}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className={`text-sm font-semibold ${(creator.engagementRate ?? 0) >= 4 ? "text-[var(--color-success)]" : "text-[var(--color-muted)]"}`}>
                        {sort === "reach" ? (creator.reach == null ? "Unavailable" : creator.reach.toLocaleString()) : sort === "views" ? (creator.views == null ? "Unavailable" : creator.views.toLocaleString()) : creator.engagementRate == null ? "Unavailable" : `${creator.engagementRate.toFixed(2)}%`}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm font-semibold text-[var(--color-ink)]">
                          {creator.averageLikes == null ? "Unavailable" : creator.averageLikes.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {creator.growthPercentage !== undefined && creator.growthPercentage !== null ? (
                          <span className={`text-sm font-semibold ${creator.growthPercentage >= 0 ? "text-[var(--color-success)]" : "text-[var(--color-error)]"}`}>
                            {creator.growthPercentage >= 0 ? "+" : "-"} {Math.abs(creator.growthPercentage).toFixed(1)}%
                          </span>
                        ) : (
                           <span className="text-sm text-[var(--color-muted)]">N/A</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleMessage(creator.id)}
                            className="p-2 rounded-xl text-[var(--color-accent)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-accent-deep)] transition-colors"
                            title="Message creator"
                            aria-label="Message creator"
                          >
                            <Mail className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleInvite(creator)}
                            className="p-2 rounded-xl border border-[var(--color-rule)] bg-white text-[var(--color-ink)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-accent)] transition-colors"
                            title="Invite to campaign"
                            aria-label="Invite to campaign"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => toggleSave(creator.id, isSaved(creator.id))}
                            className={`p-2 rounded-xl transition-colors ${saveClass}`}
                            title={isSaved(creator.id) ? "Unsave creator" : "Save creator"}
                            aria-label={isSaved(creator.id) ? "Unsave creator" : "Save creator"}
                          >
                            <Users className="w-4 h-4" />
                          </button>
                          <Link
                            href={`/dashboard/brand/creators/${creator.username}`}
                            className="p-2 rounded-xl text-[var(--color-accent)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-accent-deep)] transition-colors"
                            title="View profile"
                            aria-label="View profile"
                          >
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-sm text-[var(--color-muted)]">
              Showing {creators.length} of {pagination.total} creators
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { if (pagination.hasPrev) setPage((p) => p - 1); }}
                disabled={!pagination.hasPrev || isRefreshing}
                className="rounded-xl border border-[var(--color-rule)] bg-white px-3.5 py-2 text-sm text-[var(--color-muted)] disabled:opacity-50 disabled:cursor-not-allowed transition hover:bg-[var(--color-paper-2)]"
              >
                Prev
              </button>
              <span className="text-sm text-[var(--color-ink)]">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                onClick={() => { if (pagination.hasNext) setPage((p) => p + 1); }}
                disabled={!pagination.hasNext || isRefreshing}
                className="rounded-xl border border-[var(--color-rule)] bg-white px-3.5 py-2 text-sm text-[var(--color-muted)] disabled:opacity-50 disabled:cursor-not-allowed transition hover:bg-[var(--color-paper-2)]"
              >
                Next
              </button>
            </div>
            {isRefreshing && (
              <span className="text-xs text-[var(--color-accent)] font-medium animate-pulse motion-reduce:animate-none">
                Refreshing…
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {renderPageContent()}
      {inviteModalOpen && inviteCreator && (
        <InviteModal
          open={inviteModalOpen}
          onClose={() => setInviteModalOpen(false)}
          creator={inviteCreator}
          onInviteSent={handleInviteSent}
        />
      )}
    </>
  );
}
