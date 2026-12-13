"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SafeAvatar from "@/components/shared/SafeAvatar";
import { Filter, Clock, Users as UsersIcon, Play } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatINR } from "@/lib/utils/format";

const PLATFORMS = ["Instagram", "YouTube", "TikTok", "Multi-platform"];
const CATEGORIES = ["Fashion", "Lifestyle", "Technology", "Gaming", "Fitness", "Food", "Travel", "Beauty", "Education", "Entertainment", "Finance", "Photography", "Health"];
const SORTS = [
  { value: "recent", label: "Recently Published" },
  { value: "budget_high", label: "Highest Budget" },
  { value: "budget_low", label: "Lowest Budget" },
  { value: "deadline", label: "Earliest Deadline" },
];

interface Campaign {
  id: string;
  title: string;
  description: string;
  categories: string;
  platform: string;
  totalBudget: number;
  creatorBudget: number | null;
  minFollowers: number;
  minEngagementRate: number;
  creatorsRequired: number;
  deliverables: string;
  applicationDeadline: string | null;
  status: string;
  brandName: string;
  brandAvatar: string | null;
  brandIsVerified: boolean;
  applicationCount: number;
  createdAt: string;
}

interface FilterState {
  search: string;
  category: string;
  platform: string;
  minBudget: string;
  maxBudget: string;
  minFollowers: string;
  sort: string;
}

const DEFAULT_FILTERS: FilterState = {
  search: "",
  category: "all",
  platform: "all",
  minBudget: "",
  maxBudget: "",
  minFollowers: "",
  sort: "recent",
};

export default function DiscoverCampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  });
  const [filtersOpen, setFiltersOpen] = useState(false);

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        search: filters.search,
        category: filters.category,
        platform: filters.platform,
        minBudget: filters.minBudget,
        maxBudget: filters.maxBudget,
        minFollowers: filters.minFollowers,
        sort: filters.sort,
        page: String(pagination.page),
        limit: String(pagination.limit),
      });
      const res = await fetch(`/api/creator/campaigns?${params.toString()}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Unable to load campaigns.");
      const data = await res.json();
      setCampaigns(data.campaigns ?? []);
      setPagination(data.pagination ?? { page: 1, limit: 20, total: 0, totalPages: 0, hasNext: false, hasPrev: false });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.page, pagination.limit]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchCampaigns();
  }, [fetchCampaigns]);

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, page }));
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.search) count++;
    if (filters.category !== "all") count++;
    if (filters.platform !== "all") count++;
    if (filters.minBudget) count++;
    if (filters.maxBudget) count++;
    if (filters.minFollowers) count++;
    return count;
  }, [filters]);

  if (loading) {
    return (
      <div className="px-6 py-8 lg:px-8">
        <h1 className="text-2xl font-display font-extrabold tracking-wider text-[var(--color-ink)] mb-6">Discover Campaigns</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-6 animate-pulse">
              <div className="h-4 w-3/4 rounded bg-[var(--color-paper-2)] mb-4" />
              <div className="h-3 w-1/2 rounded bg-[var(--color-paper-3)]" />
              <div className="h-16 w-full mt-4 rounded bg-[var(--color-paper-2)]" />
              <div className="h-4 w-1/3 mt-2 rounded bg-[var(--color-paper-3)]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-6 py-8 lg:px-8">
        <h1 className="text-2xl font-display font-extrabold tracking-wider text-[var(--color-ink)] mb-6">Discover Campaigns</h1>
        <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-error)]/10 p-8 text-center">
          <p className="font-semibold text-[var(--color-ink)]">{error}</p>
          <button
            onClick={() => void fetchCampaigns()}
            className="mt-4 inline-flex items-center gap-2 rounded-pill border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent-soft)]"
          >
            <Play className="w-3 h-3" />
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-6 py-8 lg:px-8">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-display font-extrabold tracking-wider text-[var(--color-ink)]">
            Discover Campaigns
          </h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Browse and apply to brand campaigns that match your profile.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setFiltersOpen((prev) => !prev)}
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
              filtersOpen
                ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]"
                : "border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
            }`}
          >
            <Filter className="w-4 h-4" />
            {activeFilterCount > 0 ? `${activeFilterCount} filters` : "Filters"}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {filtersOpen && (
          <motion.div
            initial={false}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm p-6 mb-6"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">Search</label>
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange("search", e.target.value)}
                  placeholder="Search campaigns..."
                  className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                />
              </div>
              <div>
                <label className="block mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">Category</label>
                <select
                  value={filters.category}
                  onChange={(e) => handleFilterChange("category", e.target.value)}
                  className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                >
                  <option value="all">All Categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">Platform</label>
                <select
                  value={filters.platform}
                  onChange={(e) => handleFilterChange("platform", e.target.value)}
                  className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                >
                  <option value="all">All Platforms</option>
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">Sort By</label>
                <select
                  value={filters.sort}
                  onChange={(e) => handleFilterChange("sort", e.target.value)}
                  className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                >
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">Min Budget (₹)</label>
                <input
                  type="number"
                  value={filters.minBudget}
                  onChange={(e) => handleFilterChange("minBudget", e.target.value)}
                  placeholder="0"
                  className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                />
              </div>
              <div>
                <label className="block mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">Max Budget (₹)</label>
                <input
                  type="number"
                  value={filters.maxBudget}
                  onChange={(e) => handleFilterChange("maxBudget", e.target.value)}
                  placeholder="0"
                  className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                />
              </div>
              <div>
                <label className="block mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">Min Followers</label>
                <input
                  type="number"
                  value={filters.minFollowers}
                  onChange={(e) => handleFilterChange("minFollowers", e.target.value)}
                  placeholder="0"
                  className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] text-xs font-semibold text-[var(--color-ink-2)] transition hover:bg-[var(--color-paper-2)]"
              >
                Reset
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {campaigns.length === 0 ? (
        <div className="rounded-card border-2 border-dashed border-[var(--color-rule)] bg-[var(--color-paper-2)] p-12 text-center">
          <Clock className="w-8 h-8 text-[var(--color-muted)] mb-4" />
          <p className="text-sm font-semibold text-[var(--color-ink)]">
            {activeFilterCount > 0 ? "No campaigns match your filters" : "No campaigns available"}
          </p>
          <p className="text-xs text-[var(--color-muted)] mt-1">
            {activeFilterCount > 0 ? "Try adjusting your filters to see more campaigns." : "Check back soon for new campaign opportunities."}
          </p>
          {activeFilterCount > 0 && (
            <button
              onClick={resetFilters}
              className="mt-4 inline-flex items-center gap-2 rounded-pill border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent-soft)]"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-[var(--color-muted)]">
              Showing {campaigns.length} of {pagination.total} campaigns
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (pagination.hasPrev) handlePageChange(pagination.page - 1);
                }}
                disabled={!pagination.hasPrev || loading}
                className="px-3 py-1.5 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] text-xs font-semibold text-[var(--color-ink-2)] disabled:opacity-50 disabled:cursor-not-allowed transition hover:bg-[var(--color-paper-2)]"
              >
                Prev
              </button>
              <span className="text-xs text-[var(--color-ink-2)]">Page {pagination.page} of {pagination.totalPages}</span>
              <button
                onClick={() => {
                  if (pagination.hasNext) handlePageChange(pagination.page + 1);
                }}
                disabled={!pagination.hasNext || loading}
                className="px-6 py-1.5 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] text-xs font-semibold text-[var(--color-ink-2)] disabled:opacity-50 disabled:cursor-not-allowed transition hover:bg-[var(--color-paper-2)]"
              >
                Next
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {campaigns.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function CampaignCard({ campaign }: { campaign: Campaign }) {

  return (
    <Link
      href={`/dashboard/creator/campaigns/${campaign.id}`}
      className="group rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm overflow-hidden hover:border-[var(--color-accent)] transition-colors"
    >
      <div className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {campaign.brandAvatar ? (
              <SafeAvatar
                src={campaign.brandAvatar}
                alt={campaign.brandName}
                width={32}
                height={32}
                className="h-8 w-8 rounded-full bg-[var(--color-paper-2)] object-cover border border-[var(--color-rule)]"
                priority
              />
            ) : (
              <div className="h-8 w-8 rounded-full bg-[var(--color-accent)] flex items-center justify-center text-[var(--color-accent-ink)] font-semibold text-xs">
                {campaign.brandName.charAt(0)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                {campaign.brandName}
              </p>
              {campaign.brandIsVerified && (
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent)] text-[9px] font-bold text-[var(--color-accent-ink)]">
                  ✓
                </span>
              )}
            </div>
          </div>
          <span className={`text-[10px] font-display font-semibold px-2 py-0.5 rounded-pill ${getStatusColor(campaign.status)}`}>
            {campaign.status.charAt(0) + campaign.status.slice(1).toLowerCase()}
          </span>
        </div>

        <h3 className="text-base font-display font-bold text-[var(--color-ink)] mb-1 group-hover:text-[var(--color-accent)] transition-colors">
          {campaign.title}
        </h3>
        <p className="text-sm text-[var(--color-muted)] line-clamp-2 mb-3">
          {campaign.description}
        </p>

        <div className="flex flex-wrap gap-1.5 mb-3">
          {campaign.categories.split(",").filter(Boolean).map((cat) => (
            <span key={cat} className="px-2 py-0.5 rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-xs text-[var(--color-ink-2)]">
              {cat.trim()}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="p-2 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
            <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Budget</p>
            <p className="text-sm font-bold text-[var(--color-ink)]">
              {formatINR(campaign.totalBudget)}
            </p>
          </div>
          <div className="p-2 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
            <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Min Followers</p>
            <p className="text-sm font-bold text-[var(--color-ink)]">
              {campaign.minFollowers.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[var(--color-rule)]">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3 h-3 text-[var(--color-muted)]" />
            <span className="text-xs text-[var(--color-muted)]">
              {campaign.applicationDeadline ? new Date(campaign.applicationDeadline).toLocaleDateString() : "No deadline"}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <UsersIcon className="w-3 h-3 text-[var(--color-muted)]" />
            <span className="text-xs text-[var(--color-muted)]">{campaign.applicationCount} applicants</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    DRAFT: "text-[var(--color-muted)] bg-[var(--color-paper-2)]",
    PUBLISHED: "text-[var(--color-accent)] bg-[var(--color-accent-soft)]",
    ACTIVE: "text-success bg-[var(--color-success)]/10",
    PAUSED: "text-[var(--color-muted)] bg-[var(--color-paper-2)]",
    COMPLETED: "text-[var(--color-ink-2)] bg-[var(--color-paper-2)]",
    CANCELLED: "text-[var(--color-error)] bg-[var(--color-error)]/10",
  };
  return colors[status] ?? colors.DRAFT;
}
