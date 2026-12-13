"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatINR } from "@/lib/utils/format";
import PageHeader from "@/components/shared/PageHeader";
import LoadingSkeleton from "@/components/shared/LoadingSkeleton";
import FilterBar from "@/components/shared/FilterBar";
import Tabs from "@/components/shared/Tabs";
import EmptyState from "@/components/shared/EmptyState";

interface Application {
  id: string;
  campaignId: string;
  campaignTitle: string;
  campaignStatus: string;
  creatorId: string;
  creatorUsername: string | null;
  creatorDisplayName?: string | null;
  creatorAvatar?: string | null;
  creatorNiche?: string | null;
  creatorFollowers: number | null;
  creatorEngagementRate: number | null;
  creatorIsVerified: boolean;
  creatorInstagramVerified: boolean;
  proposedPrice?: number | null;
  message?: string | null;
  status: string;
  appliedAt: string;
  updatedAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: "text-[var(--color-muted)] bg-[var(--color-paper-2)]",
  SHORTLISTED: "text-[var(--color-accent)] bg-[var(--color-accent-soft)]",
  ACCEPTED: "text-success bg-[var(--color-success)]/10",
  REJECTED: "text-[var(--color-error)] bg-[var(--color-error)]/10",
  WITHDRAWN: "text-[var(--color-ink-2)] bg-[var(--color-paper-2)]",
};

const STATUS_ACTIONS: Record<string, { label: string; color: string; nextStatus: string }> = {
  PENDING: { label: "Accept", color: "bg-[var(--color-success)] text-white hover:brightness-95", nextStatus: "ACCEPTED" },
  SHORTLISTED: { label: "Accept", color: "bg-[var(--color-success)] text-white hover:brightness-95", nextStatus: "ACCEPTED" },
  ACCEPTED: { label: "Reject", color: "bg-[var(--color-error)] text-white hover:brightness-95", nextStatus: "REJECTED" },
  REJECTED: { label: "Reopen", color: "bg-[var(--color-muted)] text-[var(--color-muted)]/10 hover:bg-[var(--color-muted)]/20", nextStatus: "PENDING" },
  WITHDRAWN: { label: "Reopen", color: "bg-[var(--color-muted)] text-[var(--color-muted)]/10 hover:bg-[var(--color-muted)]/20", nextStatus: "PENDING" },
};

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updateConfirm, setUpdateConfirm] = useState<{ id: string; status: string } | null>(null);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        status: statusFilter === "all" ? "" : statusFilter,
        page: "1",
        limit: "50",
      });
      const res = await fetch(`/api/brand/applications?${params.toString()}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Unable to load applications.");
      const data = await res.json();
      setApplications(data.applications ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchApplications();
  }, [fetchApplications]);

  const handleUpdate = (id: string, status: string) => {
    setUpdateConfirm({ id, status });
  };

  const confirmUpdate = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/brand/applications?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Unable to update application.");
      setApplications((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status } : a))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update application.");
    } finally {
      setUpdateConfirm(null);
    }
  };

  const filtered = useMemo(
    () =>
      statusFilter === "all"
        ? applications
        : applications.filter((a) => a.status === statusFilter),
    [applications, statusFilter]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    applications.forEach((a) => {
      counts[a.status] = (counts[a.status] || 0) + 1;
    });
    return counts;
  }, [applications]);

  if (loading) {
    return (
      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader eyebrow="Brand workspace" title="Applications" subtitle="Review and manage creator applications for your campaigns." />
        <LoadingSkeleton variant="table" count={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader eyebrow="Brand workspace" title="Applications" subtitle="Review and manage creator applications for your campaigns." />
        <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-error)]/10 p-8 text-center">
          <p className="font-semibold text-[var(--color-ink)]">{error}</p>
          <button
            onClick={() => void fetchApplications()}
            className="mt-4 inline-flex items-center gap-2 rounded-pill border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent-soft)]"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader eyebrow="Brand workspace" title="Applications" subtitle="Review and manage creator applications for your campaigns." action={<Link href="/dashboard/brand/discover-creators" className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--color-rule)] px-4 text-sm font-semibold text-[var(--color-accent)] hover:bg-[var(--color-paper-2)]"><ArrowRight className="h-4 w-4" />Browse Creators</Link>} />

      <FilterBar resultSummary={`${filtered.length} applications`}>
        <Tabs label="Filter applications by status" value={statusFilter} onChange={setStatusFilter} options={[
          "all",
          "PENDING",
          "SHORTLISTED",
          "ACCEPTED",
          "REJECTED",
          "WITHDRAWN",
        ].map((s) => {
          const count = statusCounts[s] || 0;
          return { value: s, label: s === "all" ? "All" : s.charAt(0) + s.slice(1).toLowerCase(), count };
        })} />
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState icon={<ChevronDown className="h-6 w-6" aria-hidden="true" />} title="No applications" description="Creator applications will appear here when they apply to your campaigns." />
      ) : (
        <div className="overflow-x-auto rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm">
          <table className="w-full min-w-[850px] text-left border-b border-[var(--color-rule)]">
            <thead>
              <tr className="bg-[var(--color-paper-2)]">
                <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)]">Creator</th>
                <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)]">Campaign</th>
                <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)]">Proposed Price</th>
                <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)]">Status</th>
                <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)]">Applied</th>
                <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)] text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-rule)]">
              {filtered.map((app) => {
                const action = STATUS_ACTIONS[app.status as keyof typeof STATUS_ACTIONS];
                const actionButton = action ? (
                  <button
                    key="action"
                    onClick={() => handleUpdate(app.id, action.nextStatus)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors ${action.color}`}
                  >
                    {action.label}
                  </button>
                ) : null;
                return (
                  <tr key={app.id} className="hover:bg-[var(--color-paper-2)] transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-[var(--color-paper-2)] flex items-center justify-center text-[var(--color-accent)] font-semibold text-sm">
                          {app.creatorDisplayName?.charAt(0) || app.creatorUsername?.charAt(0).toUpperCase() || "C"}
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/dashboard/brand/creators/${app.creatorId}`}
                            className="block"
                          >
                            <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                              {app.creatorDisplayName || (app.creatorUsername ? `@${app.creatorUsername}` : "Creator")}
                            </p>
                            <p className="text-xs text-[var(--color-muted)] truncate">
                              {app.creatorUsername ? `@${app.creatorUsername}` : "Instagram not added"} • {app.creatorNiche || "Creator"}
                            </p>
                          </Link>
                          <span className="text-[10px] text-[var(--color-muted)]">{app.creatorInstagramVerified ? "Instagram connected" : "Instagram unverified"}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                        {app.campaignTitle}
                      </p>
                      <p className="text-xs text-[var(--color-muted)]">{app.campaignStatus}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-sm font-semibold ${app.proposedPrice ? "text-[var(--color-ink)]" : "text-[var(--color-muted)]"}`}>
                        {app.proposedPrice ? formatINR(app.proposedPrice) : "—"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-xs font-display font-semibold px-2.5 py-1 rounded-pill ${STATUS_COLORS[app.status]}`}>
                        {app.status.charAt(0) + app.status.slice(1).toLowerCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs text-[var(--color-muted)]">
                        {new Date(app.appliedAt).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center gap-2">
                        {actionButton}
                        <Link
                          href={`/dashboard/brand/creators/${app.creatorId}`}
                          className="p-2 rounded-card text-[var(--color-accent)] hover:bg-[var(--color-paper-2)] transition-colors"
                          title="View Profile"
                        >
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {updateConfirm && (
        <AnimatePresence>
          <motion.div
            initial={false}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative w-full max-w-md rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-card p-6"
          >
            <h3 className="text-sm font-display font-semibold text-[var(--color-ink)] mb-2">
              Update Application Status
            </h3>
            <p className="text-xs text-[var(--color-muted)] mb-6">
              Change this application to {updateConfirm.status.charAt(0) + updateConfirm.status.slice(1).toLowerCase()}?
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setUpdateConfirm(null)}
                className="px-4 py-2 rounded-card text-sm font-medium text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => confirmUpdate(updateConfirm.id, updateConfirm.status)}
                className="px-4 py-2 rounded-card text-sm font-medium text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)] transition-colors"
              >
                Confirm
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
