"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Trash2, User as UserIcon } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import LoadingSkeleton from "@/components/shared/LoadingSkeleton";
import EmptyState from "@/components/shared/EmptyState";

interface SavedCreator {
  id: string;
  creatorId: string;
  creatorUsername: string | null;
  creatorDisplayName?: string | null;
  creatorName?: string | null;
  creatorAvatar?: string | null;
  creatorNiche?: string | null;
  creatorFollowers: number | null;
  creatorEngagementRate: number | null;
  creatorIsVerified: boolean;
  creatorInstagramVerified: boolean;
  savedAt: string;
}

export default function SavedCreatorsPage() {
  const [savedCreators, setSavedCreators] = useState<SavedCreator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [unsaveConfirm, setUnsaveConfirm] = useState<string | null>(null);

  const fetchSavedCreators = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/brand/saved-creators", {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Unable to load saved creators.");
      const data = await res.json();
      setSavedCreators(data.savedCreators ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSavedCreators([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchSavedCreators();
  }, [fetchSavedCreators]);

  const handleUnsave = (id: string) => {
    setUnsaveConfirm(id);
  };

  const confirmUnsave = async (id: string) => {
    try {
      const res = await fetch(`/api/brand/saved-creators?creatorId=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Unable to unsave creator.");
      setSavedCreators((prev) => prev.filter((s) => s.creatorId !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to unsave creator.");
    } finally {
      setUnsaveConfirm(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader eyebrow="Brand workspace" title="Saved Creators" subtitle="Your saved creators for future campaigns and collaborations." />
        <LoadingSkeleton variant="card" count={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader eyebrow="Brand workspace" title="Saved Creators" subtitle="Your saved creators for future campaigns and collaborations." />
        <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-error)]/10 p-8 text-center">
          <p className="font-semibold text-[var(--color-ink)]">{error}</p>
          <button
            onClick={() => void fetchSavedCreators()}
            className="mt-4 inline-flex items-center gap-2 rounded-pill border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent-soft)]"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const formatFollowers = (count: number) =>
    new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(count);

  return (
    <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader eyebrow="Brand workspace" title="Saved Creators" subtitle="Your saved creators for future campaigns and collaborations." action={<Link href="/dashboard/brand/discover-creators" className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--color-rule)] px-4 text-sm font-semibold text-[var(--color-accent)] hover:bg-[var(--color-paper-2)]"><ArrowRight className="h-4 w-4" />Browse Creators</Link>} />

      {savedCreators.length === 0 ? (
        <EmptyState icon={<UserIcon className="h-6 w-6" aria-hidden="true" />} title="No saved creators" description="Save creators you discover to collaborate with them later." action={<Link
            href="/dashboard/brand/discover-creators"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 text-sm font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent-soft)]"
          >
            Discover Creators
          </Link>} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedCreators.map((sc) => (
            <div
              key={sc.creatorId}
              className={`rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm transition-colors hover:shadow-card`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-[var(--color-paper-2)] flex items-center justify-center text-[var(--color-accent)] font-semibold text-sm">
                    {sc.creatorDisplayName?.charAt(0) || sc.creatorUsername?.charAt(0).toUpperCase() || "C"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/dashboard/brand/creators/${sc.creatorId}`}
                      className="block"
                    >
                      <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                        {sc.creatorDisplayName || (sc.creatorUsername ? `@${sc.creatorUsername}` : sc.creatorName || "Creator")}
                      </p>
                      <p className="text-xs text-[var(--color-muted)] truncate">
                        {sc.creatorUsername ? `@${sc.creatorUsername}` : "Instagram not added"} · {sc.creatorNiche || "Creator"}
                      </p>
                    </Link>
                    {sc.creatorInstagramVerified ? <span className="text-[10px] text-[var(--color-accent)]">Instagram connected</span> : <span className="text-[10px] text-[var(--color-muted)]">Instagram unverified</span>}
                  </div>
                </div>
                {unsaveConfirm !== sc.creatorId && (
                  <button
                    onClick={() => handleUnsave(sc.creatorId)}
                    className="p-2 text-[var(--color-ink-2)] hover:text-[var(--color-error)] hover:bg-[var(--color-error)]/10 transition-colors"
                    title="Unsave creator"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Followers</span>
                  <span className="text-sm font-semibold text-[var(--color-ink)]">
                    {sc.creatorFollowers === null ? "Unavailable" : formatFollowers(sc.creatorFollowers)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Engagement Rate</span>
                  <span className="text-sm font-semibold text-[var(--color-muted)]">{sc.creatorEngagementRate === null ? "Unavailable" : `${sc.creatorEngagementRate.toFixed(2)}%`}</span>
                </div>
              </div>
              <div className="mt-6 flex gap-2">
                <Link
                  href={`/dashboard/brand/creators/${sc.creatorId}`}
                  className="flex-1 flex items-center justify-center gap-2 rounded-pill border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 py-2 text-xs font-semibold text-[var(--color-accent)] shadow-sm transition hover:bg-[var(--color-paper-2)]"
                >
                  View Profile
                </Link>
                <Link href={`/dashboard/brand/creators/${sc.creatorId}`} title="Open creator actions" className="rounded-pill bg-[var(--color-accent)] px-3 py-2 text-xs font-semibold text-[var(--color-accent-ink)] transition hover:bg-[var(--color-accent-deep)]">Creator actions</Link>
              </div>
              {unsaveConfirm === sc.creatorId && (
                <div className="mt-4 flex justify-end gap-2">
                  <button
                    onClick={() => setUnsaveConfirm(null)}
                    className="px-3 py-1 text-sm text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => confirmUnsave(sc.creatorId)}
                    className="px-3 py-1 text-sm text-[var(--color-error)] hover:bg-[var(--color-error)]/10 transition-colors"
                  >
                    Unsave
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
