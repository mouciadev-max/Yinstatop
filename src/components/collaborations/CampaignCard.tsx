"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export type Campaign = {
  id: string;
  title: string;
  brandName: string;
  brandLogo?: string;
  niche: string;
  budget: string;
  description: string;
  deliverables: string[];
  status: "Open" | "In progress" | "Completed";
  applicants?: number;
};

type CampaignCardProps = {
  campaign: Campaign;
  onApply?: (campaign: Campaign) => void;
  onMessageBrand?: (campaign: Campaign) => void;
};

export default function CampaignCard({
  campaign,
  onApply,
  onMessageBrand,
}: CampaignCardProps) {
  const [applied, setApplied] = useState(false);
  const router = useRouter();
  const { isLoggedIn } = useAuth();

  const handleApply = () => {
    if (applied) return;

    // Must be logged in to apply
    if (!isLoggedIn) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/#campaigns`)}`);
      return;
    }

    // Replace with your API request when the backend is ready.
    onApply?.(campaign);
    setApplied(true);
  };

  const handleMessage = () => {
    // Must be logged in to message brand
    if (!isLoggedIn) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/#campaigns`)}`);
      return;
    }

    onMessageBrand?.(campaign);
  };

  return (
    <article className="group rounded-2xl border border-purple-100 bg-white p-5 shadow-[0_8px_30px_-22px_rgba(80,50,150,0.25)] transition duration-300 hover:-translate-y-1 hover:border-purple-200 hover:shadow-[0_18px_40px_-24px_rgba(117,69,237,0.3)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#9561FF] to-[#6632D9] text-lg font-bold text-white">
            {campaign.brandName.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#171326]">
              {campaign.brandName}
            </p>
            <p className="mt-1 text-xs text-[#898397]">
              {campaign.niche}
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-full bg-purple-50 px-3 py-1 text-xs font-medium text-[#7545ED]">
          {campaign.status}
        </span>
      </div>

      <h3 className="mt-5 text-lg font-bold tracking-tight text-[#171326]">
        {campaign.title}
      </h3>

      <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#777187]">
        {campaign.description}
      </p>

      <div className="mt-5 rounded-xl bg-[#FAF7FF] p-4">
        <p className="text-xs font-medium text-[#898397]">Campaign budget</p>
        <p className="mt-1 text-xl font-bold text-[#7545ED]">
          {campaign.budget}
        </p>
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#898397]">
          Deliverables
        </p>

        <div className="mt-2 flex flex-wrap gap-2">
          {campaign.deliverables.map((deliverable) => (
            <span
              key={deliverable}
              className="rounded-full border border-purple-100 bg-white px-3 py-1.5 text-xs text-[#625B73]"
            >
              {deliverable}
            </span>
          ))}
        </div>
      </div>

      {campaign.applicants !== undefined && (
        <p className="mt-4 text-xs text-[#898397]">
          {campaign.applicants} creator
          {campaign.applicants === 1 ? "" : "s"} interested
        </p>
      )}

      <div className="mt-5 flex gap-3">
        <button
          type="button"
          onClick={handleApply}
          disabled={applied || campaign.status !== "Open"}
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-[#7545ED] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#6535DD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7545ED] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-purple-200"
        >
          {applied ? "Application sent" : "Apply now"}
          {!applied && <span className="ml-2" aria-hidden="true">↗</span>}
        </button>

        <button
          type="button"
          onClick={handleMessage}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-purple-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#7545ED] transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7545ED]"
        >
          Message
        </button>
      </div>
    </article>
  );
}