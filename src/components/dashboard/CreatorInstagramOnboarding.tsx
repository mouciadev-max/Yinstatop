"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ManualInstagramProfileForm from "@/components/dashboard/ManualInstagramProfileForm";
import InstagramOAuthLink from "@/components/instagram/InstagramOAuthLink";
import { safeCreatorOnboardingDestination } from "@/lib/instagram/onboarding";

type Status = { configured: boolean; account: { status: string } | null; manualProfile?: { username: string; followers: number | null } | null; deployment?: { stablePreviewOrigin: string | null } };

export default function CreatorInstagramOnboarding({ nextPath }: { nextPath: string | null }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [showManual, setShowManual] = useState(false);
  const doneUrl = safeCreatorOnboardingDestination(nextPath);

  useEffect(() => {
    let active = true;
    fetch("/api/instagram/status", { cache: "no-store" }).then((response) => response.ok ? response.json() : null).then((data: Status | null) => { if (active) setStatus(data && data.deployment?.stablePreviewOrigin && window.location.origin !== data.deployment.stablePreviewOrigin ? { ...data, configured: false } : data); }).catch(() => { if (active) setStatus(null); });
    return () => { active = false; };
  }, []);

  return <main className="min-h-screen bg-[var(--color-canvas)] px-4 py-12 text-[var(--color-ink)] sm:px-6">
    <section className="mx-auto max-w-3xl rounded-3xl border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm sm:p-9">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-accent)]">Creator setup · optional</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">Add Instagram when you’re ready</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--color-muted)]">Your Yinstatop account is ready. Connect a professional account for authorized analytics, add a public profile link yourself, or skip this step and use your dashboard now.</p>

      {status?.account?.status === "CONNECTED" ? <div className="mt-7 rounded-2xl border border-emerald-200 bg-emerald-50 p-5"><p className="font-semibold text-emerald-900">Instagram is already connected</p><p className="mt-1 text-sm text-emerald-800">You can manage the connection from Creator Settings.</p><Link href="/dashboard/creator/settings" className="mt-4 inline-flex h-10 items-center rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white">Manage Instagram</Link></div> : <div className="mt-7 grid gap-4 md:grid-cols-2">
        <article className="flex flex-col rounded-2xl border border-purple-200 bg-purple-50/50 p-5">
          <h2 className="font-semibold">Connect for verified analytics</h2>
          <p className="mt-2 flex-1 text-sm leading-6 text-[var(--color-muted)]">Authorize your own professional account through Meta. You can choose your connection later in Settings.</p>
          {status?.configured ? <div className="mt-5"><InstagramOAuthLink className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#7545ED] px-4 py-2.5 text-sm font-semibold text-white">{status.account?.status === "REAUTH_REQUIRED" ? "Reconnect Instagram" : status.manualProfile ? "Connect Instagram to verify" : "Connect Instagram"}</InstagramOAuthLink></div> : <p className="mt-5 text-sm text-amber-800">Instagram authorization availability could not be confirmed. You can continue and check Creator Settings later.</p>}
        </article>
        <article className="flex flex-col rounded-2xl border border-[var(--color-rule)] p-5">
          <h2 className="font-semibold">Add a public profile manually</h2>
          <p className="mt-2 flex-1 text-sm leading-6 text-[var(--color-muted)]">Add your handle and an optional follower count. Self-reported information is kept separate from Instagram data and does not qualify for verified rankings.</p>
          <button type="button" onClick={() => setShowManual((value) => !value)} className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--color-rule)] px-4 py-2.5 text-sm font-semibold hover:bg-[var(--color-paper-2)]">{showManual ? "Close manual entry" : "Add Instagram manually"}</button>
        </article>
      </div>}

      {showManual && <div className="mt-5"><ManualInstagramProfileForm initialUsername={status?.manualProfile?.username} initialFollowers={status?.manualProfile?.followers} /></div>}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-rule)] pt-5">
        <p className="text-xs text-[var(--color-muted)]">Connecting is optional. You can cancel Meta authorization or come back later.</p>
        <Link href={doneUrl} className="inline-flex h-10 items-center justify-center rounded-xl px-4 text-sm font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]">Skip for now <span className="ml-1" aria-hidden="true">→</span></Link>
      </div>
    </section>
  </main>;
}
