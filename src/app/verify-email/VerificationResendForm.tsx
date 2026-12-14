"use client";

import { useActionState } from "react";
import { resendSignupVerification, type AuthActionResult } from "@/app/actions/auth";

export default function VerificationResendForm() {
  const [result, action, pending] = useActionState(
    (_state: AuthActionResult | null, data: FormData) => resendSignupVerification(data),
    null,
  );
  return (
    <form action={action} className="mt-6 space-y-3">
      <label htmlFor="resend-address" className="block text-sm font-medium">Email address</label>
      <input id="resend-address" name="email" type="email" autoComplete="email" required className="w-full rounded-lg border border-[var(--color-rule-2)] px-3 py-2" />
      <label htmlFor="resend-password" className="block text-sm font-medium">Yinstatop password</label>
      <input id="resend-password" name="password" type="password" autoComplete="current-password" maxLength={128} required className="w-full rounded-lg border border-[var(--color-rule-2)] px-3 py-2" />
      <button type="submit" disabled={pending} className="min-h-11 w-full rounded-lg bg-[var(--color-accent)] px-4 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Requesting link…" : "Request verification link"}</button>
      {result?.success && <p role="status" className="text-sm text-[var(--color-muted)]">If the details match an account awaiting verification, a new link will be sent. Wait a minute between requests.</p>}
      {result?.error && <p role="alert" className="text-sm text-[var(--color-error)]">{result.error}</p>}
    </form>
  );
}
