"use client";

import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Handshake, Search, Trophy } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import type { PublicCampaignPreview } from "@/lib/public-homepage";

const campaignHref = "/login?callbackUrl=%2Fdashboard%2Fcreator%2Fdiscover-campaigns";

const features = [
  {
    id: "discovery",
    title: "Creator discovery",
    summary: "Find creators by niche and review the profile details and metrics they share.",
    href: "#rankings",
    action: "Browse creators",
    icon: Search,
  },
  {
    id: "rankings",
    title: "Creator rankings",
    summary: "Compare verified Instagram performance. Positions stay provisional until there are enough peers for a comparison.",
    href: "/login?callbackUrl=%2Fdashboard%2Fcreator%2Frankings",
    action: "Open rankings",
    icon: Trophy,
  },
  {
    id: "campaigns",
    title: "Brand campaigns",
    summary: "Browse briefs for Reels, Stories and posts. Review deliverables and budgets before applying.",
    href: campaignHref,
    action: "Browse campaigns",
    icon: BriefcaseBusiness,
  },
  {
    id: "invitations",
    title: "Collaboration invitations",
    summary: "Invite creators to campaigns, share a portfolio with a pitch, and discuss deliverables in your workspace.",
    href: "/#about",
    action: "See how it works",
    icon: Handshake,
  },
];

export default function ExploreSection({ campaigns }: { campaigns: Pick<PublicCampaignPreview, "id" | "title" | "brandName" | "category">[] | null }) {
  const reduceMotion = useReducedMotion();

  return (
    <section id="explore" aria-labelledby="explore-title" className="marketing-section scroll-mt-20 border-y border-[var(--color-rule)] bg-white px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
        <div className="max-w-md">
          <h2 id="explore-title" className="text-3xl font-semibold tracking-[var(--tracking-display)] text-[var(--color-ink)] sm:text-4xl">Explore Yinstatop</h2>
          <p className="mt-3 text-base leading-7 text-[var(--color-muted)]">Find people to work with, review what they share, and manage the details of a campaign.</p>
        </div>

        <ul className="divide-y divide-[var(--color-rule)] border-y border-[var(--color-rule)]">
          {features.map(({ id, title, summary, href, action, icon: Icon }) => (
            <motion.li
              key={id}
              id={id === "campaigns" ? id : undefined}
              whileHover={reduceMotion ? undefined : { backgroundColor: "var(--color-paper-2)" }}
              className="grid scroll-mt-24 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-2 px-2 py-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:px-3"
            >
              <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 text-[var(--color-accent)]" />
              <div>
                <h3 className="text-base font-semibold text-[var(--color-ink)]">{title}</h3>
                <p className="mt-1 max-w-prose text-sm leading-6 text-[var(--color-muted)]">{summary}</p>
              </div>
              <Link href={href} className="col-start-2 inline-flex min-h-8 items-center gap-2 justify-self-start text-sm font-semibold text-[var(--color-accent)] hover:underline sm:col-start-3 sm:row-start-1">
                {action} <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
              </Link>
              {id === "campaigns" && (
                <div className="col-start-2 sm:col-span-2">
                  {campaigns?.length ? (
                    <ul aria-label="Open campaign previews" className="mt-2 divide-y divide-[var(--color-rule)] border-t border-[var(--color-rule)]">
                      {campaigns.map((campaign) => (
                        <li className="py-2" key={campaign.id}>
                          <Link className="break-words text-sm font-semibold hover:underline" href={`/login?callbackUrl=${encodeURIComponent(`/dashboard/creator/campaigns/${campaign.id}`)}`}>{campaign.title}</Link>
                          {(campaign.brandName || campaign.category) && <p className="text-xs text-[var(--color-muted)]">{[campaign.brandName, campaign.category].filter(Boolean).join(" · ")}</p>}
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-sm text-[var(--color-muted)]">{campaigns === null ? "Campaign previews are temporarily unavailable." : "No open campaigns to preview yet."}</p>}
                </div>
              )}
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
