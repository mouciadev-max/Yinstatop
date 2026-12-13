"use client";

import Link from "next/link";
import { Play, ChevronRight, Users, MessageCircle } from "lucide-react";
import { useState } from "react";
import { formatINR } from "@/lib/utils/format";

interface Campaign {
  id: string;
  title: string;
  description: string | null;
  product: string | null;
  objective: string | null;
  targetAudience: string | null;
  categories: string | null;
  location: string | null;
  platform: string | null;
  minFollowers: number;
  minEngagementRate: number;
  creatorsRequired: number;
  totalBudget: number;
  creatorBudget: number | null;
  deliverables: string | null;
  startDate: Date | null;
  endDate: Date | null;
  applicationDeadline: Date | null;
  status: string;
  brandId: string;
  brand: { companyName: string | null };
  applications: Array<{
    id: string;
    campaignId: string;
    creatorId: string;
    brandId: string;
    proposedPrice: number | null;
    message: string | null;
    status: string;
    appliedAt: Date;
    updatedAt: Date;
    creator: {
      id: string;
      username: string | null;
      displayName: string | null;
      avatarUrl: string | null;
      niche: string | null;
      followers: number;
      engagementRate: number;
      isVerified: boolean;
    };
  }>;
  _count: {
    applications: number;
    collaborations: number;
  };
}

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  ACTIVE: "Active",
  PAUSED: "Paused",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const STATUS_ACTIONS: Record<string, { label: string; color: string; nextStatus: string }> = {
  DRAFT: { label: "Publish", color: "bg-[var(--color-success)] text-white hover:brightness-95", nextStatus: "PUBLISHED" },
  PUBLISHED: { label: "Pause", color: "bg-[var(--color-muted)] text-[var(--color-muted)]/10 hover:bg-[var(--color-muted)]/20", nextStatus: "PAUSED" },
  ACTIVE: { label: "Pause", color: "bg-[var(--color-muted)] text-[var(--color-muted)]/10 hover:bg-[var(--color-muted)]/20", nextStatus: "PAUSED" },
  PAUSED: { label: "Publish", color: "bg-[var(--color-success)] text-white hover:brightness-95", nextStatus: "PUBLISHED" },
  COMPLETED: { label: "Reopen", color: "bg-[var(--color-muted)] text-[var(--color-muted)]/10 hover:bg-[var(--color-muted)]/20", nextStatus: "PUBLISHED" },
};

export default function BrandCampaignDetailsClient({ campaign }: { campaign: Campaign }) {
  return (
    <div>
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-8">
        <div>
          <Link
            href="/dashboard/brand/campaigns"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-accent)] hover:underline mb-2"
          >
            <ChevronRight className="w-3 h-3" />
            Back to Campaigns
          </Link>
          <h1 className="text-2xl font-display font-extrabold tracking-wider text-[var(--color-ink)]">
            {campaign.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Manage campaign details, applications, and collaborations.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <CampaignStatusBadge status={campaign.status} />
          <CampaignStatusButton campaignId={campaign.id} currentStatus={campaign.status} />
          <Link
            href="/dashboard/brand/campaigns/create"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 py-2.5 text-sm font-display font-semibold text-[var(--color-accent-ink)] shadow-lg shadow-[var(--shadow-card)] transition hover:bg-[var(--color-accent-deep)]"
          >
            <Play className="w-4 h-4" />
            Create Another
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm overflow-hidden mb-8">
            <div className="p-6 border-b border-[var(--color-rule)]">
              <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-2">Campaign Details</h2>
              {campaign.description && (
                <p className="text-sm text-[var(--color-muted)]">{campaign.description}</p>
              )}
            </div>
            <div className="divide-y divide-[var(--color-rule)] p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Brand</p>
                  <p className="text-sm font-semibold text-[var(--color-ink)]">
                    {campaign.brand.companyName ?? "Unknown Brand"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Platform</p>
                  <p className="text-sm font-semibold text-[var(--color-ink)]">
                    {campaign.platform ?? "Not specified"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Categories</p>
                  <p className="text-sm font-semibold text-[var(--color-ink)]">
                    {campaign.categories ?? "Not specified"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Location</p>
                  <p className="text-sm font-semibold text-[var(--color-ink)]">
                    {campaign.location ?? "Not specified"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Total Budget</p>
                  <p className="text-sm font-semibold text-[var(--color-ink)]">
                      {formatINR(campaign.totalBudget)}
                    </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Per Creator Budget</p>
                  <p className="text-sm font-semibold text-[var(--color-ink)]">
                      {campaign.creatorBudget ? formatINR(campaign.creatorBudget) : "Not set"}
                    </p>
                </div>
              </div>

              {campaign.objective && (
                <div className="mt-6">
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Objective</p>
                  <p className="text-sm text-[var(--color-ink)]">{campaign.objective}</p>
                </div>
              )}

              {campaign.targetAudience && (
                <div className="mt-6">
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Target Audience</p>
                  <p className="text-sm text-[var(--color-ink)]">{campaign.targetAudience}</p>
                </div>
              )}

              {campaign.deliverables && (
                <div className="mt-6">
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Deliverables</p>
                  <div className="flex flex-wrap gap-2">
                    {campaign.deliverables.split(",").map((d) => (
                      <span key={d} className="px-2.5 py-1 rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-xs text-[var(--color-ink-2)]">
                        {d.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Min Followers</p>
                  <p className="text-sm font-semibold text-[var(--color-ink)]">
                    {campaign.minFollowers.toLocaleString()}
                  </p>
                </div>
                <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Min Engagement Rate</p>
                  <p className="text-sm font-semibold text-[var(--color-ink)]">
                    {campaign.minEngagementRate.toFixed(2)}%
                  </p>
                </div>
                <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Creators Required</p>
                  <p className="text-sm font-semibold text-[var(--color-ink)]">
                    {campaign.creatorsRequired}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                {campaign.startDate && (
                  <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                    <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Start Date</p>
                    <p className="text-sm font-semibold text-[var(--color-ink)]">
                      {new Date(campaign.startDate).toLocaleDateString()}
                    </p>
                  </div>
                )}
                {campaign.endDate && (
                  <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                    <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">End Date</p>
                    <p className="text-sm font-semibold text-[var(--color-ink)]">
                      {new Date(campaign.endDate).toLocaleDateString()}
                    </p>
                  </div>
                )}
                {campaign.applicationDeadline && (
                  <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                    <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Application Deadline</p>
                    <p className="text-sm font-semibold text-[var(--color-ink)]">
                      {new Date(campaign.applicationDeadline).toLocaleDateString()}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm overflow-hidden">
            <div className="p-6 border-b border-[var(--color-rule)]">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-display font-bold text-[var(--color-ink)]">
                  Applications ({campaign._count.applications})
                </h2>
                <span className="text-xs font-semibold text-[var(--color-muted)]">
                  {campaign._count.collaborations} collaborations
                </span>
              </div>
            </div>

            {campaign.applications.length === 0 ? (
              <div className="p-8 text-center">
                <Users className="w-8 h-8 text-[var(--color-muted)] mb-4" />
                <p className="text-sm font-semibold text-[var(--color-ink)]">No applications yet</p>
                <p className="text-xs text-[var(--color-muted)] mt-1">
                  Creators will apply to this campaign here.
                </p>
              </div>
            ) : (
              <table className="w-full text-left divide-y divide-[var(--color-rule)]">
                <thead>
                  <tr className="bg-[var(--color-paper-2)]">
                    <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)]">Creator</th>
                    <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)]">Proposed Price</th>
                    <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)]">Status</th>
                    <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)]">Applied</th>
                    <th className="px-6 py-4 text-xs font-display font-semibold text-[var(--color-muted)] text-right"></th>
                  </tr>
                </thead>
                <tbody>
                  {campaign.applications.map((app) => (
                    <tr key={app.id} className="hover:bg-[var(--color-paper-2)] transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-[var(--color-paper-2)] flex items-center justify-center text-[var(--color-accent)] font-semibold text-sm">
                            {app.creator.displayName?.charAt(0) || app.creator.username?.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/dashboard/brand/creators/${app.creator.username ?? app.creator.id}`}
                              className="block"
                            >
                              <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                                {app.creator.displayName || app.creator.username || "Unknown"}
                              </p>
                              <p className="text-xs text-[var(--color-muted)] truncate">
                                @{app.creator.username ?? "unknown"} • {app.creator.niche ?? "N/A"}
                              </p>
                            </Link>
                            {app.creator.isVerified && (
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent)] text-[10px] font-bold text-[var(--color-accent-ink)]">
                                ✓
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-sm font-semibold ${app.proposedPrice ? "text-[var(--color-ink)]" : "text-[var(--color-muted)]"}`}>
                          {app.proposedPrice ? formatINR(app.proposedPrice) : "—"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-xs font-display font-semibold px-2.5 py-1 rounded-pill ${getStatusColor(app.status)}`}>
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
                          <ApplicationStatusButton
                            applicationId={app.id}
                            currentStatus={app.status}
                          />
                          <Link
                            href={`/dashboard/brand/creators/${app.creator.username ?? app.creator.id}`}
                            className="p-2 rounded-card text-[var(--color-accent)] hover:bg-[var(--color-paper-2)] transition-colors"
                            title="View Profile"
                          >
                            <ChevronRight className="w-3 h-3" />
                          </Link>
                          <Link
                            href={`/dashboard/brand/messages?creatorId=${encodeURIComponent(app.creator.id)}`}
                            className="p-2 rounded-card text-[var(--color-accent)] hover:bg-[var(--color-paper-2)] transition-colors"
                            title="Message Creator"
                          >
                            <MessageCircle className="w-3 h-3" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm p-6 sticky top-24">
            <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Campaign Stats</h2>
            <div className="space-y-4">
              <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Applications</p>
                <p className="text-lg font-bold text-[var(--color-ink)]">{campaign._count.applications}</p>
              </div>
              <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Collaborations</p>
                <p className="text-lg font-bold text-[var(--color-ink)]">{campaign._count.collaborations}</p>
              </div>
              <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Conversion Rate</p>
                <p className="text-lg font-bold text-[var(--color-ink)]">
                  {campaign._count.applications > 0 ? ((campaign._count.collaborations / campaign._count.applications) * 100).toFixed(1) + "%" : "0%"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CampaignStatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    DRAFT: "text-[var(--color-muted)] bg-[var(--color-paper-2)]",
    PUBLISHED: "text-[var(--color-accent)] bg-[var(--color-accent-soft)]",
    ACTIVE: "text-success bg-[var(--color-success)]/10",
    PAUSED: "text-[var(--color-muted)] bg-[var(--color-paper-2)]",
    COMPLETED: "text-[var(--color-ink-2)] bg-[var(--color-paper-2)]",
    CANCELLED: "text-[var(--color-error)] bg-[var(--color-error)]/10",
  };
  return (
    <span className={`text-xs font-display font-semibold px-2.5 py-1 rounded-pill ${colors[status] ?? colors.DRAFT}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

function CampaignStatusButton({ campaignId, currentStatus }: { campaignId: string; currentStatus: string }) {
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");

  const action = STATUS_ACTIONS[currentStatus];
  if (!action) return null;

  const handleUpdate = async () => {
    setConfirm(false);
    setError("");
    try {
      const res = await fetch(`/api/brand/campaigns/${campaignId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: action.nextStatus }),
      });
      if (!res.ok) throw new Error("Unable to update campaign status.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update campaign status.");
    }
  };

  if (confirm) {
    return (
      <div className="relative z-50">
        <div className="fixed inset-0 bg-[var(--color-ink)]/40 backdrop-blur-sm" onClick={() => setConfirm(false)} />
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-card">
          <h3 className="text-sm font-display font-semibold text-[var(--color-ink)] mb-2">
            Update Campaign Status
          </h3>
          <p className="text-xs text-[var(--color-muted)] mb-6">
            Change this campaign to {action.nextStatus.charAt(0) + action.nextStatus.slice(1).toLowerCase()}?
          </p>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setConfirm(false)}
              className="px-4 py-2 rounded-card text-sm font-medium text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleUpdate}
              className="px-4 py-2 rounded-card text-sm font-medium text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)] transition-colors"
            >
              Confirm
            </button>
          </div>
          {error && (
            <p className="mt-4 text-xs text-[var(--color-error)]">{error}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={() => setConfirm(true)}
      className={`px-3 py-1.5 text-xs font-medium transition-colors ${action.color}`}
    >
      {action.label}
    </button>
  );
}

function ApplicationStatusButton({ applicationId, currentStatus }: { applicationId: string; currentStatus: string }) {
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");

  const actions: Record<string, { label: string; color: string; nextStatus: string }> = {
    PENDING: { label: "Accept", color: "bg-[var(--color-success)] text-white hover:brightness-95", nextStatus: "ACCEPTED" },
    SHORTLISTED: { label: "Accept", color: "bg-[var(--color-success)] text-white hover:brightness-95", nextStatus: "ACCEPTED" },
    ACCEPTED: { label: "Reject", color: "bg-[var(--color-error)] text-white hover:brightness-95", nextStatus: "REJECTED" },
    REJECTED: { label: "Reopen", color: "bg-[var(--color-muted)] text-[var(--color-muted)]/10 hover:bg-[var(--color-muted)]/20", nextStatus: "PENDING" },
    WITHDRAWN: { label: "Reopen", color: "bg-[var(--color-muted)] text-[var(--color-muted)]/10 hover:bg-[var(--color-muted)]/20", nextStatus: "PENDING" },
  };

  const action = actions[currentStatus];
  if (!action) return null;

  const handleUpdate = async () => {
    setConfirm(false);
    setError("");
    try {
      const res = await fetch(`/api/brand/applications?id=${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: action.nextStatus }),
      });
      if (!res.ok) throw new Error("Unable to update application.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update application.");
    }
  };

  if (confirm) {
    return (
      <div className="relative z-50">
        <div className="fixed inset-0 bg-[var(--color-ink)]/40 backdrop-blur-sm" onClick={() => setConfirm(false)} />
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-card">
          <h3 className="text-sm font-display font-semibold text-[var(--color-ink)] mb-2">
            Update Application Status
          </h3>
          <p className="text-xs text-[var(--color-muted)] mb-6">
            Change this application to {action.nextStatus.charAt(0) + action.nextStatus.slice(1).toLowerCase()}?
          </p>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setConfirm(false)}
              className="px-4 py-2 rounded-card text-sm font-medium text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleUpdate}
              className="px-4 py-2 rounded-card text-sm font-medium text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)] transition-colors"
            >
              Confirm
            </button>
          </div>
          {error && (
            <p className="mt-4 text-xs text-[var(--color-error)]">{error}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={() => setConfirm(true)}
      className={`px-3 py-1.5 text-xs font-medium transition-colors ${action.color}`}
    >
      {action.label}
    </button>
  );
}

function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    PENDING: "text-[var(--color-muted)] bg-[var(--color-paper-2)]",
    SHORTLISTED: "text-[var(--color-accent)] bg-[var(--color-accent-soft)]",
    ACCEPTED: "text-success bg-[var(--color-success)]/10",
    REJECTED: "text-[var(--color-error)] bg-[var(--color-error)]/10",
    WITHDRAWN: "text-[var(--color-ink-2)] bg-[var(--color-paper-2)]",
  };
  return colors[status] ?? colors.PENDING;
}
