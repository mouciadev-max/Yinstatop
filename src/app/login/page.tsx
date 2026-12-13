"use client";

import { Suspense, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { loginAction } from "@/app/actions/auth";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "";
  const { refreshUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    startTransition(async () => {
      try {
        const result = await loginAction({
          email,
          password,
          callbackUrl,
        });

        if (!result.success) {
          setError(result.error || "Invalid email or password.");
          return;
        }

        // Determine destination from server response or fallback
        const destination = result.redirectUrl || "/";

        // Refresh client-side auth state
        try {
          await refreshUser();
        } catch {
          // Ignore refresh errors - redirect will still happen
        }

        // Force full page navigation to ensure cookie is recognized
        if (typeof window !== "undefined") {
          window.location.href = destination;
        } else {
          router.push(destination);
          router.refresh();
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Sign-in failed. Please try again.");
      }
    });
  };

  return (
    <div className="w-full max-w-md p-2 sm:p-4">
      <div className="text-center">
        <Link href="/" className="inline-block">
          <Image
            src="/images/yinstatop-logo.png"
            alt="Yinstatop"
            width={160}
            height={48}
            unoptimized
            priority
            className="mx-auto h-9 w-auto object-contain mix-blend-multiply"
          />
        </Link>
        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-[#171326]">
          Welcome back
        </h1>
        <p className="mt-2 text-sm text-[#777187]">
          Sign in to apply to campaigns and manage brand partnerships.
        </p>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}
      {searchParams.get("instagram") && <div className="mt-4 rounded-xl border border-purple-200 bg-purple-50 p-3 text-xs text-purple-800" role="status">{searchParams.get("instagram") === "sign_in_required" ? "Sign in to Yinstatop first. You can connect Instagram analytics later in Creator Settings." : "Instagram was not connected. Sign in to Yinstatop first, then manage the connection in Creator Settings."}</div>}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="email"
            className="block text-xs font-semibold uppercase tracking-wider text-[#625B73]"
          >
            Email address
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
            className="mt-1.5 w-full rounded-xl border border-purple-100 px-4 py-2.5 text-sm text-[#171326] outline-none placeholder:text-[#A89EB8] focus:border-[#7545ED] focus:ring-2 focus:ring-purple-100"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-xs font-semibold uppercase tracking-wider text-[#625B73]"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="mt-1.5 w-full rounded-xl border border-purple-100 px-4 py-2.5 text-sm text-[#171326] outline-none placeholder:text-[#A89EB8] focus:border-[#7545ED] focus:ring-2 focus:ring-purple-100"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#7545ED] px-4 text-sm font-semibold text-white shadow-md shadow-purple-200 transition hover:bg-[#6535DD] disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
        >
          {isPending ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-[#777187]">
        Prefer a one-time code? <Link href="/login/email-code" className="font-semibold text-[#7545ED] hover:underline">Sign in with email</Link>
      </p>

      <p className="mt-6 text-center text-xs leading-5 text-[#898397]">
        Don&apos;t have an account?{" "}
        <Link
          href={`/signup${callbackUrl ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ""}`}
          className="font-semibold text-[#7545ED] hover:underline"
        >
          Sign up free
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--background)] px-4 py-8 sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 h-[34rem] w-[34rem] rounded-full bg-[#e9e2fb] blur-[110px]" />
      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-[var(--color-rule)] bg-white shadow-[0_24px_80px_-42px_rgba(40,28,76,.25)] lg:min-h-[680px] lg:grid-cols-[.9fr_1fr]">
        <aside className="relative hidden overflow-hidden bg-[#f3effb] p-10 lg:flex lg:flex-col lg:justify-between lg:p-12">
          <div aria-hidden="true" className="absolute -bottom-32 -right-24 h-80 w-80 rounded-full bg-[#e7defb] blur-3xl" />
          <div className="relative">
            <p className="eyebrow">Yinstatop workspace</p>
            <h2 className="mt-6 max-w-sm text-4xl font-semibold leading-[1.08] tracking-[-0.055em] text-[var(--color-ink)]">Good partnerships start with a clearer picture.</h2>
            <p className="mt-5 max-w-sm text-base leading-7 text-[var(--color-muted)]">Find campaigns, review creator profiles, and keep collaboration details together in one place.</p>
            <div className="mt-10 space-y-3">
              {["Discover creators by niche", "Review available performance signals", "Manage campaign conversations"].map((item, index) => (
                <div key={item} className="flex items-center gap-3 rounded-xl border border-white/80 bg-white/70 p-3 text-sm font-medium text-[var(--color-ink-2)]">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-[var(--color-accent-soft)] text-xs font-semibold text-[var(--color-accent)]">0{index + 1}</span>
                  {item}
                </div>
              ))}
            </div>
          </div>
          <p className="relative text-xs text-[var(--color-muted)]">A workspace for creators and the brands they work with.</p>
        </aside>
        <div className="flex items-center justify-center p-5 sm:p-8 lg:p-10">
          <Suspense fallback={<div className="h-[420px] w-full max-w-md animate-pulse rounded-2xl bg-[var(--color-paper-2)]" />}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
