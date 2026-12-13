"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Image as ImageIcon, Layers3, Video } from "lucide-react";
import {
  formatINR,
  formatINRRange,
  validateBudgetRange,
} from "@/lib/utils/format";
import FormField from "@/components/shared/FormField";
import Button from "@/components/shared/Button";
import PageHeader from "@/components/shared/PageHeader";

const DELIVERABLES = [
  {
    name: "Instagram Post",
    description: "A feed post created for your campaign.",
    Icon: ImageIcon,
  },
  {
    name: "Instagram Stories",
    description: "Short story frames shared with followers.",
    Icon: Layers3,
  },
  {
    name: "Instagram Reels",
    description: "Vertical short-form video for Instagram.",
    Icon: Video,
  },
];

const NICHES = [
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
];

const STATUSES = ["DRAFT", "PUBLISHED"];

const OBJECTIVES = [
  "Brand Awareness",
  "Engagement",
  "Sales & Conversions",
  "Website Traffic",
  "App Installs",
  "Product Launch",
  "UGC Creation",
  "Other",
];

interface FormData {
  title: string;
  product: string;
  campaignBrief: string;
  objective: string;
  targetAudience: string;
  categories: string[];
  location: string;
  platform: string;
  minFollowers: string;
  maxFollowers: string;
  minEngagementRate: string;
  creatorsRequired: string;
  minBudget: string;
  maxBudget: string;
  creatorBudget: string;
  deliverables: string[];
  startDate: string;
  endDate: string;
  applicationDeadline: string;
  status: string;
}

export default function CreateCampaignPage() {
  const [form, setForm] = useState<FormData>({
    title: "",
    product: "",
    campaignBrief: "",
    objective: "",
    targetAudience: "",
    categories: [],
    location: "",
    platform: "Instagram",
    minFollowers: "0",
    maxFollowers: "",
    minEngagementRate: "0",
    creatorsRequired: "1",
    minBudget: "0",
    maxBudget: "0",
    creatorBudget: "",
    deliverables: [],
    startDate: "",
    endDate: "",
    applicationDeadline: "",
    status: "DRAFT",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const updateField = (key: keyof FormData, value: string | string[]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleDeliverable = (deliverable: string) => {
    setForm((prev) => ({
      ...prev,
      deliverables: prev.deliverables.includes(deliverable)
        ? prev.deliverables.filter((d) => d !== deliverable)
        : [...prev.deliverables, deliverable],
    }));
  };

  const toggleCategory = (category: string) => {
    setForm((prev) => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter((c) => c !== category)
        : [...prev.categories, category],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const budgetValidation = validateBudgetRange(form.minBudget, form.maxBudget);
    if (!budgetValidation.valid) {
      setError(budgetValidation.message);
      return;
    }

    if (!form.deliverables.length) {
      setError("Choose at least one Instagram deliverable.");
      return;
    }

    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      setError("Campaign end date must be on or after the start date.");
      return;
    }

    if (form.applicationDeadline && form.startDate && form.applicationDeadline > form.startDate) {
      setError("Application deadline must be on or before the campaign start date.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/brand/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          description: form.campaignBrief,
          platform: "Instagram",
          minFollowers: Number(form.minFollowers) || 0,
          maxFollowers: form.maxFollowers ? Number(form.maxFollowers) : null,
          minEngagementRate: Number(form.minEngagementRate) || 0,
          creatorsRequired: Number(form.creatorsRequired) || 1,
          minBudget: budgetValidation.min || 0,
          maxBudget: budgetValidation.max || 0,
          totalBudget: budgetValidation.max || 0,
          creatorBudget: form.creatorBudget ? Number(form.creatorBudget) : null,
          deliverables: form.deliverables,
          categories: form.categories.join(","),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Unable to create campaign.");
      }

      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create campaign.");
    } finally {
      setLoading(false);
    }
  };

  const budgetRange = validateBudgetRange(form.minBudget, form.maxBudget);
  const budgetDisplay =
    budgetRange.min !== null && budgetRange.max !== null
      ? formatINRRange(form.minBudget, form.maxBudget)
      : `${formatINR(0)} – ${formatINR(0)}`;

  return (
    <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader eyebrow="Brand workspace" title="Create Campaign" subtitle="Write a clear Instagram brief, set your budget, then invite creators to apply. Budgets use INR." action={<Link href="/dashboard/brand/campaigns" className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--color-rule)] px-4 text-sm font-semibold text-[var(--color-accent)] hover:bg-[var(--color-paper-2)]"><ArrowRight className="h-4 w-4" />Back to campaigns</Link>} />

      <div className="max-w-[1250px] rounded-2xl border border-[var(--color-rule)] bg-white px-5 py-4 shadow-sm sm:px-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
          {["Set campaign details", "Choose Instagram content", "Review and publish"].map((step, index) => (
            <div key={step} className="flex items-center gap-2 text-[var(--color-ink-2)]">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${index === 0 ? "bg-[var(--color-accent)] text-white" : "bg-[var(--color-paper-2)] text-[var(--color-muted)]"}`}>
                {index === 0 ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
              </span>
              <span className={index === 0 ? "font-semibold text-[var(--color-ink)]" : ""}>{step}</span>
              {index < 2 && <span className="hidden text-[var(--color-rule-2)] sm:inline" aria-hidden="true">/</span>}
            </div>
          ))}
        </div>
      </div>

      {success && (
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-emerald-800 font-semibold">✓</span>
            <p className="text-sm font-semibold text-emerald-950">
              Campaign created successfully!
            </p>
          </div>
          <Link
            href="/dashboard/brand/campaigns"
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
          >
            View Campaigns
          </Link>
        </div>
      )}

      {!success && (
        <div className="max-w-[1250px]">
          <form onSubmit={handleSubmit}>
            {error && (
              <div className="rounded-xl border border-[var(--color-error)] bg-[var(--color-error)]/10 p-4 mb-6">
                <p className="text-sm text-[var(--color-error)]">{error}</p>
              </div>
            )}

            <div className="rounded-2xl border border-[var(--color-rule)] bg-white p-6 shadow-sm mb-6">
              <h2 className="text-base font-bold text-[var(--color-ink)] mb-4">
                Campaign Details
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <FormField
                    label="Campaign Title"
                    required
                  >
                    <input
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) => updateField("title", e.target.value)}
                      placeholder="e.g. Summer Style Campaign"
                      className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                    />
                  </FormField>
                </div>
                <div>
                  <FormField label="Product / Service">
                    <input
                      type="text"
                      value={form.product}
                      onChange={(e) => updateField("product", e.target.value)}
                      placeholder="e.g. Summer Collection"
                      className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                    />
                  </FormField>
                </div>
                <div className="md:col-span-2">
                  <FormField label="Campaign Objective">
                    <select
                      value={form.objective}
                      onChange={(e) => updateField("objective", e.target.value)}
                      className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                    >
                      <option value="">Select an objective</option>
                      {OBJECTIVES.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </FormField>
                </div>
                <div className="md:col-span-2">
                  <FormField label="Target Audience">
                    <textarea
                      value={form.targetAudience}
                      onChange={(e) => updateField("targetAudience", e.target.value)}
                      placeholder="e.g. Women 18-35, fashion enthusiasts in metro cities"
                      rows={3}
                      className="w-full h-24 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                    />
                  </FormField>
                </div>
                <div className="md:col-span-2">
                  <FormField label="Categories / Niches">
                    <p className="text-xs text-[var(--color-muted)] mb-2">
                      Select all niches that apply to this campaign.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {NICHES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => toggleCategory(c)}
                          className={`rounded-xl border px-3 py-1.5 text-xs transition-colors ${
                            form.categories.includes(c)
                              ? "border-[var(--color-accent)] bg-[var(--color-accent)]/10 text-[var(--color-accent)]"
                              : "border-[var(--color-rule)] bg-white text-[var(--color-ink-2)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </FormField>
                </div>
                <div>
                  <FormField label="Target Location">
                    <input
                      type="text"
                      value={form.location}
                      onChange={(e) => updateField("location", e.target.value)}
                      placeholder="e.g. India"
                      className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                    />
                  </FormField>
                </div>
                <div>
                  <FormField label="Platform">
                    <div className="flex h-10 items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 text-sm font-medium text-[var(--color-ink)]">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--color-accent-soft)] text-[var(--color-accent)]" aria-hidden="true">◎</span>
                      Instagram
                      <span className="ml-auto text-xs font-normal text-[var(--color-muted)]">Campaign platform</span>
                    </div>
                  </FormField>
                </div>
                <div className="md:col-span-2">
                  <FormField label="Campaign Brief / Description">
                    <p className="text-xs text-[var(--color-muted)] mb-2">
                      Describe campaign goals, product details, and creator expectations.
                    </p>
                    <textarea
                      value={form.campaignBrief}
                      onChange={(e) => updateField("campaignBrief", e.target.value)}
                      placeholder="Describe what you want creators to do, key messages, content guidelines, and any specific requirements..."
                      rows={5}
                      className="w-full h-32 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                    />
                  </FormField>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--color-rule)] bg-white p-6 shadow-sm mb-6">
              <h2 className="text-base font-bold text-[var(--color-ink)] mb-4">
                Requirements & Budget
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <FormField label="Min Followers">
                    <input
                      type="number"
                      value={form.minFollowers}
                      onChange={(e) => updateField("minFollowers", e.target.value)}
                      placeholder="0"
                      className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                    />
                  </FormField>
                </div>
                <div>
                  <FormField label="Max Followers (optional)">
                    <input
                      type="number"
                      value={form.maxFollowers}
                      onChange={(e) => updateField("maxFollowers", e.target.value)}
                      placeholder="No limit"
                      className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                    />
                  </FormField>
                </div>
                <div>
                  <FormField label="Min Engagement Rate (%)">
                    <input
                      type="number"
                      step="0.01"
                      value={form.minEngagementRate}
                      onChange={(e) => updateField("minEngagementRate", e.target.value)}
                      placeholder="0"
                      className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                    />
                  </FormField>
                </div>
                <div className="md:col-span-2">
                  <FormField label="Creators Required">
                    <input
                      type="number"
                      value={form.creatorsRequired}
                      onChange={(e) => updateField("creatorsRequired", e.target.value)}
                      placeholder="1"
                      className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                    />
                  </FormField>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-[var(--color-rule)]">
                <h3 className="text-xs font-bold text-[var(--color-muted)] uppercase tracking-wider mb-4">
                  Campaign Budget (INR)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <FormField label="Minimum Budget (₹)">
                      <input
                        type="number"
                        step="0.01"
                        value={form.minBudget}
                        onChange={(e) => updateField("minBudget", e.target.value)}
                        placeholder="0"
                        className={`w-full h-10 rounded-xl border text-sm outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors ${
                          form.minBudget && budgetRange.min !== null && budgetRange.min > 0
                            ? "border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink)]"
                            : "border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink)]"
                        }`}
                      />
                      <p className="mt-1 text-xs text-[var(--color-muted)]">
                        {formatINR(form.minBudget || "0")}
                      </p>
                    </FormField>
                  </div>
                  <div>
                    <FormField label="Maximum Budget (₹)">
                      <input
                        type="number"
                        step="0.01"
                        value={form.maxBudget}
                        onChange={(e) => updateField("maxBudget", e.target.value)}
                        placeholder="0"
                        className={`w-full h-10 rounded-xl border text-sm outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors ${
                          form.maxBudget && budgetRange.max !== null && budgetRange.max > 0
                            ? "border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink)]"
                            : "border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink)]"
                        }`}
                      />
                      <p className="mt-1 text-xs text-[var(--color-muted)]">
                        {formatINR(form.maxBudget || "0")}
                      </p>
                    </FormField>
                  </div>
                  <div className="flex items-end">
                    <div className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-3.5">
                      <p className="text-xs font-semibold text-[var(--color-muted)]">
                        Total Budget
                      </p>
                      <p className="text-sm font-bold text-[var(--color-ink)]">
                        {budgetDisplay}
                      </p>
                    </div>
                  </div>
                </div>
                {!budgetRange.valid && (
                  <div className="md:col-span-3 rounded-xl border border-[var(--color-error)] bg-[var(--color-error)]/10 px-4 py-3">
                    <p className="text-xs text-[var(--color-error)]">
                      {budgetRange.message}
                    </p>
                  </div>
                )}
                <div>
                  <FormField label="Budget Per Creator (₹) (optional)">
                    <input
                      type="number"
                      step="0.01"
                      value={form.creatorBudget}
                      onChange={(e) => updateField("creatorBudget", e.target.value)}
                      placeholder="0"
                      className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                    />
                  </FormField>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--color-rule)] bg-white p-6 shadow-sm mb-6">
              <h2 className="text-base font-bold text-[var(--color-ink)] mb-4">
                Deliverables
              </h2>
              <p className="text-xs text-[var(--color-muted)] mb-4">
                Select the content deliverables you expect from creators.
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {DELIVERABLES.map(({ name, description, Icon }) => {
                  const selected = form.deliverables.includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleDeliverable(name)}
                      aria-pressed={selected}
                      className={`group relative flex min-h-28 items-start gap-3 rounded-2xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] focus-visible:ring-offset-2 ${
                        selected
                          ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)]/70 shadow-sm"
                          : "border-[var(--color-rule)] bg-white hover:border-[var(--color-accent)] hover:bg-[var(--color-paper-2)]"
                      }`}
                    >
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${selected ? "bg-white text-[var(--color-accent)]" : "bg-[var(--color-paper-2)] text-[var(--color-muted)] group-hover:text-[var(--color-accent)]"}`}>
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-[var(--color-ink)]">{name}</span>
                        <span className="mt-1 block text-xs leading-5 text-[var(--color-muted)]">{description}</span>
                      </span>
                      <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${selected ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white" : "border-[var(--color-rule-2)] text-transparent"}`}>
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--color-rule)] bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-[var(--color-ink)] mb-4">
                Timeline & Status
              </h2>
              <p className="mb-5 max-w-2xl text-sm leading-6 text-[var(--color-muted)]">Set a clear window for applications and publishing. Creators will see these dates before they apply.</p>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <FormField label="Application Deadline">
                    <input
                      type="date"
                      value={form.applicationDeadline}
                      max={form.startDate || undefined}
                      onChange={(e) => updateField("applicationDeadline", e.target.value)}
                      className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                    />
                  </FormField>
                </div>
                <div>
                  <FormField label="Campaign Start Date">
                    <input
                      type="date"
                      value={form.startDate}
                      min={form.applicationDeadline || undefined}
                      onChange={(e) => updateField("startDate", e.target.value)}
                      className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                    />
                  </FormField>
                </div>
                <div>
                  <FormField label="Campaign End Date">
                    <input
                      type="date"
                      value={form.endDate}
                      min={form.startDate || undefined}
                      onChange={(e) => updateField("endDate", e.target.value)}
                      className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                    />
                  </FormField>
                </div>
              </div>
              <div className="mt-4">
                <FormField label="Initial Status">
                  <div className="flex gap-3">
                    {STATUSES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => updateField("status", s)}
                        className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                          form.status === s
                            ? "border-[var(--color-accent)] bg-[var(--color-accent)]/10 text-[var(--color-accent)]"
                            : "border-[var(--color-rule)] bg-white text-[var(--color-ink-2)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </FormField>
              </div>
            </div>

            <div className="flex justify-end pt-6">
              <Button
                type="submit"
                disabled={loading || !budgetRange.valid}
                isLoading={loading}
                className={`rounded-xl px-6 py-2.5 text-sm font-semibold shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed ${
                  budgetRange.valid
                    ? "bg-[var(--color-accent)] text-white shadow-purple-200 hover:bg-[var(--color-accent-deep)] hover:shadow-purple-300"
                    : "bg-[var(--color-paper-2)] text-[var(--color-ink-2)] border border-[var(--color-rule)]"
                }`}
              >
                {loading ? "Creating..." : "Create Campaign"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
