import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, UserRound } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import InstagramConnectionPanel from "@/components/dashboard/InstagramConnectionPanel";
import CreatorVerificationPanel from "@/components/dashboard/CreatorVerificationPanel";

export const metadata = { title: "Settings — Creator Dashboard — Yinstatop" };

const settings = [
  {
    title: "Public profile",
    description: "Update your name, bio, niche, location, portfolio link and social profiles.",
    href: "/dashboard/creator/profile",
    icon: UserRound,
    action: "Edit profile",
  },
  {
    title: "Portfolio",
    description: "Review the portfolio link that brands see on your creator profile.",
    href: "/dashboard/creator/portfolio",
    icon: BriefcaseBusiness,
    action: "View portfolio",
  },
];

export default function SettingsPage() {
  return (
    <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader eyebrow="Creator workspace" title="Settings" subtitle="Manage the profile information brands use to discover and evaluate your work." />
      <InstagramConnectionPanel />
      <CreatorVerificationPanel />
      <div className="grid max-w-4xl gap-4 md:grid-cols-2">
        {settings.map(({ title, description, href, icon: Icon, action }) => (
          <Link key={href} href={href} className="group rounded-2xl border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 shadow-sm transition-colors hover:border-[var(--color-rule-2)] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] sm:p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)]"><Icon className="h-5 w-5" aria-hidden="true" /></span>
            <h2 className="mt-4 font-semibold text-[var(--color-ink)]">{title}</h2>
            <p className="mt-1 min-h-12 text-sm leading-6 text-[var(--color-muted)]">{description}</p>
            <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-accent)]">{action}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span>
          </Link>
        ))}
      </div>
    </div>
  );
}
