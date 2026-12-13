"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Users as UsersIcon } from "lucide-react";
import { formatINR } from "@/lib/utils/format";

export interface Campaign {
  id: string;
  title: string;
  totalBudget: number;
  creatorBudget: number | null;
  minFollowers: number;
  minEngagementRate: number;
  applicationDeadline: string | null;
  status: string;
  eligibilityVerified?: boolean;
  brand: { companyName: string | null };
}

interface FormData {
  message: string;
  portfolioUrl: string;
  proposedPrice: string;
  additionalInfo: string;
}

interface CreatorApplyClientProps {
  initialCampaign: Campaign | null;
}

export default function CreatorApplyClient({
  initialCampaign,
}: CreatorApplyClientProps) {
  const [campaign] = useState<Campaign | null>(initialCampaign);
  const [form, setForm] = useState<FormData>({
    message: "",
    portfolioUrl: "",
    proposedPrice: "",
    additionalInfo: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState(false);

  if (!campaign) {
    return null;
  }

  const id = campaign.id;
  const isNegotiable = campaign.creatorBudget === null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    try {
      const res = await fetch(`/api/creator/campaigns/${id}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: form.message,
          proposedPrice: isNegotiable && form.proposedPrice ? Number(form.proposedPrice) : null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Unable to submit application.");
      }

      setSuccess(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Unable to submit application.");
    } finally {
      setSubmitting(false);
    }
  };

  const isOpen =
    (campaign.status === "PUBLISHED" || campaign.status === "ACTIVE") &&
    (!campaign.applicationDeadline || new Date(campaign.applicationDeadline) >= new Date());

  if (!isOpen) {
    return (
      <div className="px-6 py-8 lg:px-8">
        <h1 className="text-2xl font-display font-extrabold tracking-wider text-[var(--color-ink)] mb-6">Apply to Campaign</h1>
        <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-8 text-center">
          <Clock className="w-8 h-8 text-[var(--color-muted)] mb-4" />
          <p className="text-sm font-semibold text-[var(--color-ink)]">Campaign Not Accepting Applications</p>
          <p className="text-xs text-[var(--color-muted)] mt-1">
            This campaign is no longer open for applications.
          </p>
          <Link
            href="/dashboard/creator/discover-campaigns"
            className="mt-4 inline-flex items-center gap-2 rounded-pill border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent-soft)]"
          >
            <ArrowRight className="w-3 h-3" />
            Back to Discover
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="px-6 py-8 lg:px-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link
            href={`/dashboard/creator/campaigns/${id}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-accent)] hover:underline mb-2"
          >
            <ArrowRight className="w-3 h-3" />
            Back to Campaign Details
          </Link>
          <h1 className="text-2xl font-display font-extrabold tracking-wider text-[var(--color-ink)]">
            Apply to Campaign
          </h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Submit your application for &quot;{campaign.title}&quot;.
          </p>
        </div>
      </div>

      {success && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-emerald-800 font-semibold">✓</span>
            <p className="text-sm font-semibold text-emerald-950">Application submitted successfully!</p>
          </div>
          <p className="text-sm text-emerald-900">
            The brand will review your application. You can track its status in{" "}
            <Link
              href="/dashboard/creator/my-applications"
              className="font-semibold text-[var(--color-accent)] hover:underline"
            >
              My Applications
            </Link>
          </p>
        </div>
      )}

      {!success && (
        <form onSubmit={handleSubmit} className="space-y-6">
          {campaign.eligibilityVerified === false && <p className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4 text-sm text-[var(--color-muted)]">Your Instagram metrics are not connected or synchronized, so campaign requirements cannot be verified automatically. You can still apply and the Brand can review your profile manually.</p>}
          <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6">
            <div className="flex items-center gap-3 mb-4">
              <UsersIcon className="w-5 h-5 text-[var(--color-accent)]" />
              <div>
                <p className="text-sm font-semibold text-[var(--color-ink)]">
                  {campaign.brand.companyName ?? "Unknown Brand"}
                </p>
                <p className="text-xs text-[var(--color-muted)]">{campaign.title}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Total Budget</p>
                <p className="text-sm font-bold text-[var(--color-ink)]">{formatINR(campaign.totalBudget)}</p>
              </div>
              <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Per Creator Budget</p>
                <p className={`text-sm font-bold ${isNegotiable ? "text-[var(--color-accent)]" : "text-[var(--color-ink)]"}`}>
                  {isNegotiable ? "Negotiable" : formatINR(campaign.creatorBudget)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6">
            <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Proposal</h2>
            <p className="text-xs text-[var(--color-muted)] mb-3">
              Tell the brand why you&apos;re a great fit for this campaign. Mention your relevant experience and what you can bring.
            </p>
            <textarea
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              rows={6}
              placeholder="Write your personalized proposal here..."
              className="w-full h-32 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors p-3"
              required
            />
          </div>

          <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6">
            <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Portfolio & Work Samples</h2>
            <p className="text-xs text-[var(--color-muted)] mb-3">
              Share links to your portfolio, social media profiles, or previous work relevant to this campaign.
            </p>
            <input
              type="url"
              value={form.portfolioUrl}
              onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
              placeholder="https://instagram.com/yourhandle or https://yourportfolio.com"
              className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
            />
            <p className="mt-2 text-xs text-[var(--color-muted)]">
              Optional. Include links to your best work samples.
            </p>
          </div>

          {isNegotiable && (
            <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6">
              <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Proposed Compensation</h2>
              <p className="text-xs text-[var(--color-muted)] mb-3">
                This campaign allows you to propose your own compensation. Enter the amount you&apos;d like to charge per creator.
              </p>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[var(--color-ink)]">₹</span>
                <input
                  type="number"
                  step="0.01"
                  value={form.proposedPrice}
                  onChange={(e) => setForm({ ...form, proposedPrice: e.target.value })}
                  placeholder="0.00"
                  className="flex-1 h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                />
                <span className="text-xs text-[var(--color-muted)]">per creator</span>
              </div>
            </div>
          )}

          <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6">
            <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Additional Information</h2>
            <p className="text-xs text-[var(--color-muted)] mb-3">
              Is there anything else the brand should know about you or your approach to this campaign?
            </p>
            <textarea
              value={form.additionalInfo}
              onChange={(e) => setForm({ ...form, additionalInfo: e.target.value })}
              rows={4}
              placeholder="Any additional details..."
              className="w-full h-24 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors p-3"
            />
          </div>

          <div className="flex justify-end pt-6">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[var(--color-accent)] px-6 py-3 text-sm font-display font-bold text-[var(--color-accent-ink)] shadow-lg shadow-[var(--shadow-card)] transition disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[var(--color-accent-deep)] hover:shadow-purple-300"
            >
              {submitting ? "Submitting..." : "Submit Application"}
            </button>
          </div>
        </form>
      )}

      {submitError && (
        <div className="mt-4 rounded-xl border border-[var(--color-error)] bg-[var(--color-error)]/10 p-4">
          <p className="text-sm text-[var(--color-error)]">{submitError}</p>
        </div>
      )}
    </div>
  );
}
