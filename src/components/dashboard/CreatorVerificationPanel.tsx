"use client";

import { useEffect, useState } from "react";

type State = { emailVerified: boolean };
export default function CreatorVerificationPanel() {
  const [state, setState] = useState<State | null>(null);
  useEffect(() => {
    let active = true;
    fetch("/api/creator/verification/ownership", { cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (active) setState(data); })
      .catch(() => { if (active) setState(null); });
    return () => { active = false; };
  }, []);
  return <section className="max-w-4xl rounded-2xl border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 sm:p-6">
    <h2 className="text-lg font-semibold text-[var(--color-ink)]">Account verification</h2>
    <dl className="mt-4 grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl bg-white p-4"><dt className="text-xs uppercase tracking-wide text-[var(--color-muted)]">Email</dt><dd className="mt-1 font-medium">{state ? state.emailVerified ? "Verified" : "Not verified" : "Unavailable"}</dd>{state && !state.emailVerified && <a href="/login/email-code" className="mt-2 inline-block text-sm font-semibold text-[#7545ED]">Request a verification code</a>}</div>
      <div className="rounded-xl bg-white p-4"><dt className="text-xs uppercase tracking-wide text-[var(--color-muted)]">Instagram</dt><dd className="mt-1 text-sm text-[var(--color-muted)]">Check authorized account status in Settings.</dd><a href="/dashboard/creator/settings" className="mt-2 inline-block text-sm font-semibold text-[#7545ED]">Manage Instagram connection</a></div>
    </dl>
  </section>;
}
