import Link from "next/link";
import VerificationResendForm from "./VerificationResendForm";

export const metadata = { title: "Verify your email — Yinstatop", robots: { index: false, follow: false }, referrer: "strict-origin" as const };
export const dynamic = "force-dynamic";

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string | string[]; status?: string }> }) {
  const { token, status } = await searchParams;
  const valid = typeof token === "string" && /^[a-f0-9]{64}$/.test(token);
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--background)] px-5 py-10">
      <section className="w-full max-w-md rounded-2xl border border-[var(--color-rule)] bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-semibold text-[var(--color-ink)]">{status === "sent" ? "Check your inbox" : "Verify your email"}</h1>
        {valid ? (
          <>
            <p className="mt-3 text-sm text-[var(--color-muted)]">Enter the password you chose at signup to finish setting up your Yinstatop account.</p>
            {status === "password" && <p role="alert" className="mt-3 text-sm text-[var(--color-error)]">The password did not match. Try again.</p>}
            <form action="/api/auth/verify-email" method="post" className="mt-6 space-y-3">
              <input type="hidden" name="token" value={token} />
              <label htmlFor="verify-password" className="block text-sm font-medium">Yinstatop password</label>
              <input id="verify-password" name="password" type="password" autoComplete="current-password" maxLength={128} required className="w-full rounded-lg border border-[var(--color-rule-2)] px-3 py-2" />
              <button type="submit" className="min-h-11 w-full rounded-lg bg-[var(--color-accent)] px-4 text-sm font-semibold text-white">Verify email and continue</button>
            </form>
          </>
        ) : (
          <>
            {status === "sent" && <p className="mt-3 text-sm text-[var(--color-muted)]">Open the verification link from Yinstatop to finish signing up. Check spam if it hasn’t arrived.</p>}
            {status === "retry" && <p role="alert" className="mt-3 text-sm text-[var(--color-error)]">Your account was saved, but we couldn’t send the link. Wait a minute, then request a new one below.</p>}
            {status === "invalid" && <p role="alert" className="mt-3 text-sm text-[var(--color-error)]">The link is invalid, expired, or already used. Request a new link or log in if you already verified your email.</p>}
            {status === "error" && <p role="alert" className="mt-3 text-sm text-[var(--color-error)]">We couldn’t finish verification. Try the link again or request a new one.</p>}
            <VerificationResendForm />
          </>
        )}
        <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold text-[var(--color-accent)]">
          <Link href="/login">Log in</Link>
          <Link href={valid ? "/verify-email" : "/signup"}>{valid ? "Request a new link" : "Return to signup"}</Link>
        </div>
      </section>
    </main>
  );
}
