"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Clock, RefreshCw } from "lucide-react";
import { formatINR } from "@/lib/utils/format";
import PageHeader from "@/components/shared/PageHeader";
import Tabs from "@/components/shared/Tabs";
import Modal from "@/components/shared/Modal";
import Button from "@/components/shared/Button";
import LoadingSkeleton from "@/components/shared/LoadingSkeleton";
import StatusBadge from "@/components/shared/StatusBadge";
import EmptyState from "@/components/shared/EmptyState";

interface Application {
  id: string;
  campaignId: string;
  campaignTitle: string;
  campaignStatus: string;
  totalBudget: number;
  creatorBudget: number | null;
  applicationDeadline: string | null;
  proposedPrice: number | null;
  message: string | null;
  status: string;
  appliedAt: string;
  updatedAt: string;
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  SHORTLISTED: "Shortlisted",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
};

export default function MyApplicationsClient() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [withdrawConfirm, setWithdrawConfirm] = useState<string | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        status: "",
        page: "1",
        limit: "50",
      });
      const res = await fetch(`/api/creator/applications?${params.toString()}`, {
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
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchApplications();
  }, [fetchApplications]);

  const filtered = useMemo(
    () =>
      statusFilter === "all"
        ? applications
        : applications.filter((a) => a.status === statusFilter),
    [applications, statusFilter]
  );

  const handleRefresh = async () => {
    void fetchApplications();
  };

  const handleWithdraw = async () => {
    if (!withdrawConfirm) return;
    setWithdrawing(true);
    try {
      const res = await fetch("/api/creator/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: withdrawConfirm, status: "WITHDRAWN" }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Unable to withdraw application.");
      }
      setApplications((prev) =>
        prev.map((a) => (a.id === withdrawConfirm ? { ...a, status: "WITHDRAWN" } : a))
      );
      setWithdrawConfirm(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to withdraw application.");
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader title="My applications" subtitle="Track each campaign application and review its current status." />
        <LoadingSkeleton variant="table" count={5} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader title="My applications" subtitle="Track each campaign application and review its current status." />
        <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-error)]/10 p-8 text-center">
          <p className="font-semibold text-[var(--color-ink)]">{error}</p>
          <button
            onClick={handleRefresh}
            className="mt-4 inline-flex items-center gap-2 rounded-pill border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent-soft)]"
          >
            <RefreshCw className="w-3 h-3" />
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader eyebrow="Creator workspace" title="My applications" subtitle="Track each campaign application and review its current status." action={<button type="button" onClick={handleRefresh} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 text-sm font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-paper-2)]"><RefreshCw className="h-4 w-4" aria-hidden="true" />Refresh</button>} />

      <Tabs
        label="Filter applications by status"
        value={statusFilter}
        onChange={setStatusFilter}
        options={[
          "all",
          "PENDING",
          "SHORTLISTED",
          "ACCEPTED",
          "REJECTED",
          "WITHDRAWN",
        ].map((status) => ({
          value: status,
          label: status === "all" ? "All" : STATUS_LABELS[status] ?? status,
          count: applications.filter((application) => status === "all" || application.status === status).length,
        }))}
        className="w-fit max-w-full"
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-6 w-6" aria-hidden="true" />}
          title={statusFilter !== "all" ? `No ${STATUS_LABELS[statusFilter]?.toLowerCase()} applications` : "No applications yet"}
          description="Apply to campaigns from Discover Campaigns and track their status here."
          action={statusFilter !== "all" ? <Button variant="outline" onClick={() => setStatusFilter("all")}>Show all applications</Button> : <Link href="/dashboard/creator/discover-campaigns" className="inline-flex h-10 items-center rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-white">Discover campaigns</Link>}
        />
      ) : (
        <div className="overflow-hidden rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm">
          <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <caption className="sr-only">Your campaign applications</caption>
            <thead>
              <tr className="bg-[var(--color-paper-2)]">
                <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-muted)] sm:px-5">Campaign</th>
                <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-muted)] sm:px-5">Campaign status</th>
                <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-muted)] sm:px-5">Your status</th>
                <th scope="col" className="px-4 py-3 text-right text-xs font-semibold text-[var(--color-muted)] sm:px-5">Proposed price</th>
                <th scope="col" className="px-4 py-3 text-right text-xs font-semibold text-[var(--color-muted)] sm:px-5">Applied</th>
                <th scope="col" className="px-4 py-3 text-right text-xs font-semibold text-[var(--color-muted)] sm:px-5"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-rule)]">
              {filtered.map((app) => (
                <tr key={app.id} className="hover:bg-[var(--color-paper-2)] transition-colors">
                  <td className="px-6 py-4">
                    <Link
                      href={`/dashboard/creator/campaigns/${app.campaignId}`}
                      className="block"
                    >
                      <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                        {app.campaignTitle}
                      </p>
                      <p className="text-xs text-[var(--color-muted)] truncate">
                        Campaign: {app.campaignStatus}
                      </p>
                    </Link>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-xs font-display font-semibold px-2.5 py-1 rounded-pill ${getCampaignStatusColor(app.campaignStatus)}`}>
                      {app.campaignStatus.charAt(0) + app.campaignStatus.slice(1).toLowerCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={STATUS_LABELS[app.status] ?? app.status} />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className={`text-sm font-semibold ${app.proposedPrice ? "text-[var(--color-ink)]" : "text-[var(--color-muted)]"}`}>
                      {app.proposedPrice ? formatINR(app.proposedPrice) : "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="text-xs text-[var(--color-muted)]">
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {(app.status === "PENDING" || app.status === "SHORTLISTED") && (
                      <button
                        type="button"
                        onClick={() => setWithdrawConfirm(app.id)}
                        aria-label={`Withdraw application to ${app.campaignTitle}`}
                        className="px-3 py-1.5 rounded-xl border border-[var(--color-error)] bg-[var(--color-error)]/10 text-xs font-medium text-[var(--color-error)] transition hover:bg-[var(--color-error)]/20"
                      >
                        Withdraw
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(withdrawConfirm)}
        title="Withdraw application?"
        description="The brand will no longer review this application. You can still apply to other campaigns."
        onClose={() => !withdrawing && setWithdrawConfirm(null)}
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setWithdrawConfirm(null)} disabled={withdrawing}>Keep application</Button>
          <Button variant="danger" onClick={() => void handleWithdraw()} isLoading={withdrawing}>Withdraw</Button>
        </div>
      </Modal>
    </div>
  );
}

function getCampaignStatusColor(status: string): string {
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
