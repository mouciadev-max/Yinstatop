"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Play, Trash2 } from "lucide-react";
import { formatINR } from "@/lib/utils/format";
import PageHeader from "@/components/shared/PageHeader";
import FilterBar from "@/components/shared/FilterBar";
import SearchInput from "@/components/shared/SearchInput";
import Tabs from "@/components/shared/Tabs";
import DataTable, { type DataColumn } from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import LoadingSkeleton from "@/components/shared/LoadingSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import Modal from "@/components/shared/Modal";
import Button from "@/components/shared/Button";
import Toast from "@/components/shared/Toast";

interface Campaign {
  id: string;
  title: string;
  description?: string | null;
  status: string;
  totalBudget: number;
  applicationCount: number;
  collaborationCount: number;
  createdAt: string;
}

const CAMPAIGN_STATUSES = ["all", "ACTIVE", "PUBLISHED", "DRAFT", "PAUSED", "COMPLETED"];

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteConfirm, setDeleteConfirm] = useState<Campaign | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/brand/campaigns", {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Unable to load campaigns.");
      const data = await res.json();
      setCampaigns(data.campaigns ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchCampaigns();
  }, [fetchCampaigns]);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return campaigns.filter((campaign) => {
      const matchesQuery = !normalizedQuery || `${campaign.title} ${campaign.description ?? ""}`.toLowerCase().includes(normalizedQuery);
      const matchesStatus = statusFilter === "all" || campaign.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [campaigns, query, statusFilter]);

  const counts = useMemo(
    () => Object.fromEntries(CAMPAIGN_STATUSES.map((status) => [
      status,
      status === "all" ? campaigns.length : campaigns.filter((campaign) => campaign.status === status).length,
    ])),
    [campaigns]
  );

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/brand/campaigns/${deleteConfirm.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Unable to delete campaign.");
      setCampaigns((previous) => previous.filter((campaign) => campaign.id !== deleteConfirm.id));
      setDeleteConfirm(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete campaign.");
    } finally {
      setDeleting(false);
    }
  };

  const columns: DataColumn<Campaign>[] = [
    {
      key: "campaign",
      header: "Campaign",
      cell: (campaign) => (
        <Link href={`/dashboard/brand/campaigns/${campaign.id}`} className="block min-w-48">
          <span className="block truncate font-semibold text-[var(--color-ink)] hover:text-[var(--color-accent)]">{campaign.title}</span>
          {campaign.description && <span className="mt-0.5 block max-w-sm truncate text-xs text-[var(--color-muted)]">{campaign.description}</span>}
        </Link>
      ),
    },
    { key: "budget", header: "Budget", cell: (campaign) => <span className="whitespace-nowrap font-semibold tabular-nums text-[var(--color-ink)]">{formatINR(campaign.totalBudget)}</span> },
    { key: "applications", header: "Applications", cell: (campaign) => <span className="tabular-nums">{campaign.applicationCount}</span> },
    { key: "collaborations", header: "Collaborations", cell: (campaign) => <span className="tabular-nums">{campaign.collaborationCount}</span> },
    { key: "status", header: "Status", cell: (campaign) => <StatusBadge status={campaign.status} /> },
    { key: "created", header: "Created", cell: (campaign) => <time dateTime={campaign.createdAt} className="whitespace-nowrap text-xs text-[var(--color-muted)]">{new Date(campaign.createdAt).toLocaleDateString()}</time> },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      headerClassName: "w-24",
      className: "w-24",
      cell: (campaign) => (
        <div className="flex items-center justify-end gap-1">
          <Link href={`/dashboard/brand/campaigns/${campaign.id}`} aria-label={`View ${campaign.title}`} className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]">
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button type="button" onClick={() => setDeleteConfirm(campaign)} aria-label={`Delete ${campaign.title}`} className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--color-error)] hover:bg-[var(--color-error)]/10">
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  if (loading) {
    return <div className="px-4 py-6 sm:px-6 lg:px-8"><PageHeader title="Campaigns" subtitle="Manage your creator campaigns and collaborations." /><LoadingSkeleton variant="table" count={6} /></div>;
  }

  return (
    <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Brand workspace"
        title="Campaigns"
        subtitle="Manage your creator campaigns and collaborations. Budgets are shown in INR."
        action={<Link href="/dashboard/brand/campaigns/create" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-accent-ink)] shadow-sm transition-colors hover:bg-[var(--color-accent-deep)]"><Play className="h-4 w-4" aria-hidden="true" />Create campaign</Link>}
      />

      {error && (
        <Toast variant="error" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p>{error}</p>
          <Button variant="outline" size="sm" onClick={() => void fetchCampaigns()}>Try again</Button>
        </Toast>
      )}

      <FilterBar resultSummary={`Showing ${filtered.length} of ${campaigns.length} campaigns`}>
        <SearchInput value={query} onChange={setQuery} placeholder="Search campaign name or brief" label="Search campaigns" className="sm:col-span-2" />
        <Tabs
          label="Filter campaigns by status"
          value={statusFilter}
          onChange={setStatusFilter}
          options={CAMPAIGN_STATUSES.map((status) => ({
            value: status,
            label: status === "all" ? "All" : status.charAt(0) + status.slice(1).toLowerCase(),
            count: counts[status] ?? 0,
          }))}
          className="sm:col-span-2"
        />
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ArrowRight className="h-6 w-6" aria-hidden="true" />}
          title={campaigns.length === 0 ? "No campaigns yet" : "No matching campaigns"}
          description={campaigns.length === 0 ? "Create your first campaign to start building creator partnerships." : "Try another search or status filter."}
          action={campaigns.length === 0 ? <Link href="/dashboard/brand/campaigns/create" className="inline-flex h-10 items-center rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-white">Create campaign</Link> : undefined}
        />
      ) : (
        <DataTable
          caption="Brand campaigns"
          rows={filtered}
          columns={columns}
          getRowKey={(campaign) => campaign.id}
          className="motion-safe:animate-[fade-in_220ms_ease-out]"
        />
      )}

      <Modal
        open={Boolean(deleteConfirm)}
        title="Delete campaign?"
        description="This action cannot be undone. The campaign and its related applications and collaborations will be removed."
        onClose={() => !deleting && setDeleteConfirm(null)}
      >
        {deleteConfirm && <p className="mb-5 rounded-lg bg-[var(--color-paper-2)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]">{deleteConfirm.title}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteConfirm(null)} disabled={deleting}>Cancel</Button>
          <Button variant="danger" onClick={() => void confirmDelete()} isLoading={deleting}>Delete campaign</Button>
        </div>
      </Modal>
    </div>
  );
}
