"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import SafeAvatar from "@/components/shared/SafeAvatar";
import { Search as SearchIcon, Filter, SlidersHorizontal, List, Grid } from "lucide-react";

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

const SORTS = [
  { value: "recent", label: "Recently joined" },
  { value: "name", label: "Name A–Z" },
] as const;

const DEFAULT_LIMIT = 12;

function formatFollowers(count: number | null): string {
  if (count === null) return "Unavailable";
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(count);
}

interface DiscoverCreator {
  id: string;
  username: string | null;
  instagramUsername: string | null;
  displayName: string | null;
  name: string;
  niche: string;
  location: string | null;
  profileImage: string | null;
  instagramUrl: string | null;
  instagramVerification: "verified_connected" | "unverified_manual" | "not_added";
  isInstagramVerified: boolean;
  metricsShared: boolean;
  followers: number | null;
  engagementRate: number | null;
  metricUpdatedAt: string | null;
}

interface DiscoverResponse {
  creators: DiscoverCreator[];
  pagination: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

function SkeletonCard() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[var(--color-rule)] bg-white p-4 animate-pulse">
      <div className="h-40 w-full rounded-xl bg-[var(--color-paper-2)]" />
      <div className="h-4 w-3/4 rounded bg-[var(--color-paper-2)]" />
      <div className="h-3 w-1/2 rounded bg-[var(--color-paper-2)]" />
      <div className="h-3 w-1/4 rounded bg-[var(--color-paper-2)]" />
    </div>
  );
}

interface FilterState {
  search: string;
  niche: string;
  minFollowers: string;
  maxFollowers: string;
  minEngagement: string;
  location: string;
  verifiedOnly: boolean;
  sort: string;
  page: number;
  limit: number;
  view: "grid" | "list";
}

export default function DiscoverCreatorsPage() {
  const [filters, setFilters] = useState<FilterState>({
    search: "",
    niche: "All",
    minFollowers: "",
    maxFollowers: "",
    minEngagement: "",
    location: "",
    verifiedOnly: false,
    sort: "recent",
    page: 1,
    limit: DEFAULT_LIMIT,
    view: "grid",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<DiscoverResponse | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [savingIds, setSavingIds] = useState<Set<string>>(new Set());

  const fetchCreators = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        sort: filters.sort,
        niche: filters.niche,
        location: filters.location,
        minFollowers: filters.minFollowers,
        maxFollowers: filters.maxFollowers,
        minEngagement: filters.minEngagement,
        verifiedOnly: String(filters.verifiedOnly),
        page: String(filters.page),
        limit: String(filters.limit),
      });
      if (filters.search) params.set("search", filters.search);

      const res = await fetch(`/api/creators/discovery?${params.toString()}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error("Unable to load creators. Please try again.");
      }

      const result = (await res.json()) as DiscoverResponse;
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong while loading creators.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [filters.sort, filters.niche, filters.location, filters.minFollowers, filters.maxFollowers, filters.minEngagement, filters.verifiedOnly, filters.page, filters.limit, filters.search]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchCreators();
  }, [filters.search, filters.niche, filters.sort, filters.limit, fetchCreators]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchCreators();
  }, [filters.page, fetchCreators]);
  const creators = useMemo(() => data?.creators ?? [], [data]);
  const pagination = useMemo(() => data?.pagination ?? { page: 1, limit: DEFAULT_LIMIT, total: 0, totalPages: 0, hasNext: false, hasPrev: false }, [data]);

  useEffect(() => {
    let active = true;
    fetch("/api/brand/saved-creators", { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() : null)
      .then((result) => {
        if (active && Array.isArray(result?.savedCreators)) {
          setSavedIds(new Set(result.savedCreators.map((saved: { creatorId: string }) => saved.creatorId)));
        }
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  const toggleSaved = async (creatorId: string) => {
    setSavingIds((current) => new Set(current).add(creatorId));
    try {
      const isSaved = savedIds.has(creatorId);
      const response = isSaved
        ? await fetch(`/api/brand/saved-creators?creatorId=${encodeURIComponent(creatorId)}`, { method: "DELETE" })
        : await fetch("/api/brand/saved-creators", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ creatorId }) });
      if (!response.ok) return;
      setSavedIds((current) => {
        const next = new Set(current);
        if (isSaved) next.delete(creatorId);
        else next.add(creatorId);
        return next;
      });
    } finally {
      setSavingIds((current) => { const next = new Set(current); next.delete(creatorId); return next; });
    }
  };

  if (loading) {
    return (
      <div className="px-6 py-8 lg:px-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] mb-6 flex items-center gap-2">
          <SlidersHorizontal className="w-5 h-5 text-[var(--color-accent)]" />
          Discover Creators
        </h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-6 py-8 lg:px-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] mb-6">Discover Creators</h1>
        <div className="rounded-2xl border border-[var(--color-error)] bg-white p-8 text-center">
          <p className="font-semibold text-[var(--color-ink)]">We couldn&apos;t load creators.</p>
          <p className="mt-2 text-sm text-[var(--color-muted)]">{error}</p>
          <button
            onClick={() => void fetchCreators()}
            className="mt-5 rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-deep)]"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const displayCreators = creators;

  return (
    <div className="px-6 py-8 lg:px-8">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-[var(--color-accent)]" />
            Discover Creators
          </h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Find and connect with creators for your next campaign.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setFiltersOpen(!filtersOpen)}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-3 py-2.5 text-sm font-semibold text-[var(--color-accent)] shadow-sm transition hover:bg-[var(--color-paper-2)]"
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>
          <div className="flex items-center gap-1 border border-[var(--color-rule)] rounded-xl overflow-hidden">
            <button
              onClick={() => setFilters((prev) => ({ ...prev, view: "grid" }))}
              className={`p-2.5 text-sm transition ${filters.view === "grid" ? "bg-[var(--color-paper-2)] text-[var(--color-accent)]" : "text-[var(--color-ink-2)] hover:text-[var(--color-accent)]"}`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setFilters((prev) => ({ ...prev, view: "list" }))}
              className={`p-2.5 text-sm transition ${filters.view === "list" ? "bg-[var(--color-paper-2)] text-[var(--color-accent)]" : "text-[var(--color-ink-2)] hover:text-[var(--color-accent)]"}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Advanced Filters Panel */}
      {filtersOpen && (
        <div className="mb-6 rounded-2xl border border-[var(--color-rule)] bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[var(--color-ink)]">Advanced Filters</h3>
            <button
              onClick={() => {
                setFilters((prev) => ({
                  ...prev,
                  search: "",
                  niche: "All",
                  minFollowers: "",
                  maxFollowers: "",
                  minEngagement: "",
                  location: "",
                  verifiedOnly: false,
                }));
              }}
              className="text-xs font-semibold text-[var(--color-accent)] hover:underline"
            >
              Clear All
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="col-span-full lg:col-span-2">
              <label className="block mb-1.5 text-xs font-semibold text-[var(--color-muted)]">Search</label>
              <div className="relative">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-muted)]" />
                <input
                  ref={searchInputRef}
                  value={filters.search}
                  onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))}
                  onKeyDown={(e) => e.key === "Enter" && void fetchCreators()}
                  placeholder="Search creators by name or username..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors placeholder:text-[var(--color-muted)]"
                />
              </div>
            </div>
            <div>
              <label className="block mb-1.5 text-xs font-semibold text-[var(--color-muted)]">Niche</label>
              <div className="flex flex-wrap gap-2">
                {NICHES.map((n) => (
                  <button
                    key={n}
                    onClick={() => setFilters((prev) => ({ ...prev, niche: n, page: 1 }))}
                    aria-pressed={filters.niche === n}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] ${
                      filters.niche === n
                        ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                        : "border-[var(--color-rule)] bg-white text-[var(--color-ink-2)] hover:border-purple-300 hover:text-[var(--color-accent)]"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block mb-1.5 text-xs font-semibold text-[var(--color-muted)]">Min Followers</label>
              <input
                type="number"
                value={filters.minFollowers}
                onChange={(e) => setFilters((prev) => ({ ...prev, minFollowers: e.target.value }))}
                placeholder="0"
                className="w-full h-9 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
              />
            </div>
            <div>
              <label className="block mb-1.5 text-xs font-semibold text-[var(--color-muted)]">Max Followers</label>
              <input
                type="number"
                value={filters.maxFollowers}
                onChange={(e) => setFilters((prev) => ({ ...prev, maxFollowers: e.target.value }))}
                placeholder="∞"
                className="w-full h-9 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
              />
            </div>
            <div>
              <label className="block mb-1.5 text-xs font-semibold text-[var(--color-muted)]">Min Engagement %</label>
              <input
                type="number"
                value={filters.minEngagement}
                onChange={(e) => setFilters((prev) => ({ ...prev, minEngagement: e.target.value }))}
                placeholder="0"
                className="w-full h-9 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
              />
            </div>
            <div>
              <label className="block mb-1.5 text-xs font-semibold text-[var(--color-muted)]">Location</label>
              <input
                type="text"
                value={filters.location}
                onChange={(e) => setFilters((prev) => ({ ...prev, location: e.target.value }))}
                placeholder="City, Country"
                className="w-full h-9 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                id="verified-only"
                type="checkbox"
                checked={filters.verifiedOnly}
                onChange={(e) => setFilters((prev) => ({ ...prev, verifiedOnly: e.target.checked }))}
                className="w-4 h-4 rounded border-[var(--color-rule)] text-[var(--color-accent)] focus:ring-[var(--color-accent)]"
              />
              <label htmlFor="verified-only" className="text-sm text-[var(--color-ink)]">
                Instagram-connected creators only
              </label>
            </div>
          </div>
          <div className="mt-4 flex items-end gap-2">
            <button
              onClick={() => void fetchCreators()}
              className="flex-1 rounded-xl bg-[var(--color-accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-deep)]"
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}

      {/* Results Header */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-[var(--color-muted)]">
          Showing {displayCreators.length} of {pagination.total} creators
        </p>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-[var(--color-muted)]">Sort by</label>
          <select
            value={filters.sort}
            onChange={(e) => setFilters((prev) => ({ ...prev, sort: e.target.value, page: 1 }))}
            className="rounded-xl border border-[var(--color-rule)] bg-white px-3 py-2 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)]"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Creator Grid */}
      <div className={`grid gap-6 ${filters.view === "grid" ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col gap-3"}`}>
        {displayCreators.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--color-rule)] bg-[var(--color-paper)] p-12 text-center lg:col-span-3">
            <Filter className="w-8 h-8 text-[var(--color-muted)] mb-3" />
            <p className="text-sm font-semibold text-[var(--color-ink)]">No creators found</p>
            <p className="text-xs text-[var(--color-muted)] mt-1">
              Try adjusting your search or filter criteria.
            </p>
            <button
              onClick={() => {
                setFilters({
                  search: "",
                  niche: "All",
                  minFollowers: "",
                  maxFollowers: "",
                  minEngagement: "",
                  location: "",
                  verifiedOnly: false,
                  sort: "recent",
                  page: 1,
                  limit: DEFAULT_LIMIT,
                  view: "grid",
                });
                void fetchCreators();
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent)]/10"
            >
              Reset filters
            </button>
          </div>
        ) : (
          displayCreators.map((creator) => (
            <div
              key={creator.id}
              className={`rounded-2xl border border-[var(--color-rule)] bg-white p-4 shadow-sm transition-colors hover:shadow-card ${filters.view === "list" ? "flex flex-col md:flex-row md:items-center gap-4" : ""}`}
            >
              <div className="flex items-center gap-3 mb-3 md:mb-0">
                {creator.profileImage ? (
                  <SafeAvatar
                    src={creator.profileImage}
                    alt={creator.name}
                    width={48}
                    height={48}
                    className="h-12 w-12 rounded-full bg-[var(--color-paper-2)] object-cover border border-[var(--color-rule)]"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-[var(--color-paper-2)] flex items-center justify-center text-[var(--color-accent)] font-semibold text-sm border border-[var(--color-rule)]">
                    {creator.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--color-ink)] truncate">{creator.name}</p>
                  <p className="text-xs text-[var(--color-muted)] truncate">{creator.instagramUsername ? `@${creator.instagramUsername}` : "Instagram username not added"}</p>
                  <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${creator.isInstagramVerified ? "bg-emerald-50 text-emerald-800" : creator.instagramUrl ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
                    {creator.isInstagramVerified ? "Connected · ownership verified" : creator.instagramUrl ? "Manual profile · unverified" : "Instagram not added"}
                  </span>
                </div>
              </div>
              <div className="space-y-2 mb-3 md:mb-0 md:flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Niche</span>
                  <span className="text-xs font-semibold text-[var(--color-ink)]">{creator.niche}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Followers</span>
                  <span className="text-xs font-semibold text-[var(--color-ink)]">{creator.followers == null ? "Unavailable" : formatFollowers(creator.followers)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Engagement</span>
                  <span className={`text-xs font-semibold ${(creator.engagementRate ?? 0) >= 4 ? "text-[var(--color-success)]" : "text-[var(--color-muted)]"}`}>
                    {creator.engagementRate == null ? "Unavailable" : `${creator.engagementRate.toFixed(2)}%`}
                  </span>
                </div>
              </div>
              <div className="flex gap-2 md:ml-auto">
                <Link
                  href={`/dashboard/brand/creators/${creator.id}`}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-3 py-2 text-xs font-semibold text-[var(--color-accent)] shadow-sm transition hover:bg-[var(--color-paper-2)]"
                >
                  View Profile
                </Link>
                <button
                  onClick={() => void toggleSaved(creator.id)}
                  disabled={savingIds.has(creator.id)}
                  className="rounded-xl bg-[var(--color-accent)] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[var(--color-accent-deep)] disabled:opacity-60"
                  aria-label={savedIds.has(creator.id) ? "Remove saved creator" : "Save creator"}
                  aria-pressed={savedIds.has(creator.id)}
                >
                  {savingIds.has(creator.id) ? "Saving…" : savedIds.has(creator.id) ? "Saved" : "Save"}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      <div className="mt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-sm text-[var(--color-muted)]">
          Showing {displayCreators.length} of {pagination.total} creators
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { if (pagination.hasPrev) setFilters((prev) => ({ ...prev, page: prev.page - 1 })); }}
            disabled={!pagination.hasPrev}
            className="rounded-xl border border-[var(--color-rule)] bg-white px-3.5 py-2 text-sm text-[var(--color-muted)] disabled:opacity-50 disabled:cursor-not-allowed transition hover:bg-[var(--color-paper-2)]"
          >
            Prev
          </button>
          <span className="text-sm text-[var(--color-ink)]">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => { if (pagination.hasNext) setFilters((prev) => ({ ...prev, page: prev.page + 1 })); }}
            disabled={!pagination.hasNext}
            className="rounded-xl border border-[var(--color-rule)] bg-white px-3.5 py-2 text-sm text-[var(--color-muted)] disabled:opacity-50 disabled:cursor-not-allowed transition hover:bg-[var(--color-paper-2)]"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
