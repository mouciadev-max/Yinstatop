"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import PageHeader from "@/components/shared/PageHeader";
import LoadingSkeleton from "@/components/shared/LoadingSkeleton";
import FilterBar from "@/components/shared/FilterBar";
import Tabs from "@/components/shared/Tabs";
import EmptyState from "@/components/shared/EmptyState";

interface Deliverable {
  id: string;
  type: string;
  status: string;
  submittedContent?: string | null;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  feedback?: string | null;
}

interface Collaboration {
  id: string;
  campaignId: string;
  campaignTitle: string;
  campaignStatus: string;
  creatorId: string;
  creatorUsername: string;
  creatorDisplayName?: string | null;
  creatorAvatar?: string | null;
  creatorNiche?: string | null;
  creatorIsVerified: boolean;
  agreedPayment?: number | null;
  status: string;
  submittedAt?: string | null;
  approvedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  deliverables: Deliverable[];
}

const STATUS_COLORS: Record<string, string> = {
  ACCEPTED: "text-[var(--color-accent)] bg-[var(--color-paper-2)]",
  IN_PROGRESS: "text-[var(--color-muted)] bg-[var(--color-paper-2)]",
  SUBMITTED: "text-[var(--color-accent)] bg-[var(--color-paper-2)]",
  REVISION_REQUESTED: "text-[var(--color-error)] bg-[var(--color-error)]/10",
  APPROVED: "text-success bg-[var(--color-success)]/10",
  COMPLETED: "text-[var(--color-ink-2)] bg-[var(--color-paper-2)]",
};

const NEXT_STATUS: Record<string, { label: string; color: string; next: string }> = {
  ACCEPTED: { label: "Start Work", color: "bg-[var(--color-success)] text-white hover:brightness-95", next: "IN_PROGRESS" },
  IN_PROGRESS: { label: "Mark Submitted", color: "bg-[var(--color-accent)] text-white hover:brightness-95", next: "SUBMITTED" },
  SUBMITTED: { label: "Request Revision", color: "bg-[var(--color-error)] text-white hover:brightness-95", next: "REVISION_REQUESTED" },
  REVISION_REQUESTED: { label: "Approve", color: "bg-[var(--color-success)] text-white hover:brightness-95", next: "APPROVED" },
  APPROVED: { label: "Mark Complete", color: "bg-[var(--color-ink-2)] text-white hover:brightness-95", next: "COMPLETED" },
};

export default function CollaborationsPage() {
  const [collaborations, setCollaborations] = useState<Collaboration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updateConfirm, setUpdateConfirm] = useState<{ id: string; status: string } | null>(null);

  const fetchCollaborations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        status: statusFilter === "all" ? "" : statusFilter,
        page: "1",
        limit: "50",
      });
      const res = await fetch(`/api/brand/collaborations?${params.toString()}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Unable to load collaborations.");
      const data = await res.json();
      setCollaborations(data.collaborations ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setCollaborations([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchCollaborations();
  }, [fetchCollaborations]);

  const handleUpdate = (id: string, status: string) => {
    setUpdateConfirm({ id, status });
  };

  const confirmUpdate = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/brand/collaborations?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Unable to update collaboration.");
      setCollaborations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status } : c))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update collaboration.");
    } finally {
      setUpdateConfirm(null);
    }
  };

  const filtered = useMemo(
    () =>
      statusFilter === "all"
        ? collaborations
        : collaborations.filter((c) => c.status === statusFilter),
    [collaborations, statusFilter]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    collaborations.forEach((c) => {
      counts[c.status] = (counts[c.status] || 0) + 1;
    });
    return counts;
  }, [collaborations]);

  if (loading) {
    return (
      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader eyebrow="Brand workspace" title="Collaborations" subtitle="Manage confirmed creator partnerships and deliverables." />
        <LoadingSkeleton variant="table" count={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader eyebrow="Brand workspace" title="Collaborations" subtitle="Manage confirmed creator partnerships and deliverables." />
        <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-error)]/10 p-8 text-center">
          <p className="font-semibold text-[var(--color-ink)]">{error}</p>
          <button
            onClick={() => void fetchCollaborations()}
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
      <PageHeader eyebrow="Brand workspace" title="Collaborations" subtitle="Manage confirmed creator partnerships and deliverables." action={<Link href="/dashboard/brand/discover-creators" className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--color-rule)] px-4 text-sm font-semibold text-[var(--color-accent)] hover:bg-[var(--color-paper-2)]"><ArrowRight className="h-4 w-4" />Browse Creators</Link>} />

      <FilterBar resultSummary={`${filtered.length} collaborations`}>
        <Tabs label="Filter collaborations by status" value={statusFilter} onChange={setStatusFilter} options={[
          "all",
          "ACCEPTED",
          "IN_PROGRESS",
          "SUBMITTED",
          "REVISION_REQUESTED",
          "APPROVED",
          "COMPLETED",
        ].map((s) => {
          const count = statusCounts[s] || 0;
          return { value: s, label: s === "all" ? "All" : s.charAt(0) + s.slice(1).toLowerCase(), count };
        })} />
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState icon={<Clock className="h-6 w-6" aria-hidden="true" />} title="No collaborations" description="Accepted creator applications will appear here as collaborations." />
      ) : (
        <div className="overflow-x-auto rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm">
          <table className="w-full min-w-[850px] text-left border-b border-[var(--color-rule)]">
            <thead>
              <tr className="bg-[var(--color-paper-2)]">
                <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)]">Creator</th>
                <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)]">Campaign</th>
                <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)]">Agreed Payment</th>
                <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)]">Status</th>
                <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)]">Deliverables</th>
                <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)] text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-rule)]">
              {filtered.map((c) => {
                const action = NEXT_STATUS[c.status as keyof typeof NEXT_STATUS];
                const actionButton = action ? (
                  <button
                    key="action"
                    onClick={() => handleUpdate(c.id, action.next)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors ${action.color}`}
                  >
                    {action.label}
                  </button>
                ) : null;
                const pendingCount = c.deliverables.filter((d) => d.status !== "APPROVED").length;
                return (
                  <tr key={c.id} className="hover:bg-[var(--color-paper-2)] transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-[var(--color-paper-2)] flex items-center justify-center text-[var(--color-accent)] font-semibold text-sm">
                          {c.creatorDisplayName?.charAt(0) || c.creatorUsername.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/dashboard/brand/creators/${c.creatorUsername}`}
                            className="block"
                          >
                            <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                              {c.creatorDisplayName || c.creatorUsername}
                            </p>
                            <p className="text-xs text-[var(--color-muted)] truncate">
                              @{c.creatorUsername} • {c.creatorNiche}
                            </p>
                          </Link>
                          {c.creatorIsVerified && (
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent)] text-[10px] font-bold text-[var(--color-accent-ink)]">
                              ✓
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                        {c.campaignTitle}
                      </p>
                      <p className="text-xs text-[var(--color-muted)]">{c.campaignStatus}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-sm font-semibold ${c.agreedPayment ? "text-[var(--color-ink)]" : "text-[var(--color-muted)]"}`}>
                        {c.agreedPayment ? `$${c.agreedPayment.toLocaleString()}` : "—"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-xs font-display font-semibold px-2.5 py-1 rounded-pill ${STATUS_COLORS[c.status]}`}>
                        {c.status.charAt(0) + c.status.slice(1).toLowerCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-sm font-semibold ${
                        pendingCount === 0 ? "text-[var(--color-success)]" : "text-[var(--color-muted)]"
                      }`}>
                        {c.deliverables.length - pendingCount}/{c.deliverables.length}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center gap-2">
                        {actionButton}
                        <Link
                          href={`/dashboard/brand/creators/${c.creatorUsername}`}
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
              Update Collaboration Status
            </h3>
            <p className="text-xs text-[var(--color-muted)] mb-6">
              Change this collaboration to {updateConfirm.status.charAt(0) + updateConfirm.status.slice(1).toLowerCase()}?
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
