"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { signupAction } from "@/app/actions/auth";

function SignupForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "";
  const requestedRole = searchParams.get("role");
  const { refreshUser } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<"creator" | "brand">(
    requestedRole === "brand" ? "brand" : "creator"
  );
  const [profileInfo, setProfileInfo] = useState("");
  const [generalError, setGeneralError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, setIsPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError("");
    setFieldErrors({});

    if (password !== confirmPassword) {
      setFieldErrors({ confirmPassword: "Passwords do not match." });
      return;
    }

    setIsPending(true);
    try {
      const result = await signupAction({
        name,
        email,
        password,
        confirmPassword,
        role,
        profileInfo,
        callbackUrl,
      });

      if (!result.success) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setGeneralError(result.error || "Signup failed. Please try again.");
        return;
      }

      if (result.redirectUrl?.startsWith("/verify-email?")) {
        window.location.assign(result.redirectUrl);
        return;
      }

      try {
        await refreshUser();
      } catch {
        // The server session cookie remains authoritative if this refresh fails.
      }
      const destination =
        result.redirectUrl ||
        (role === "brand" ? "/dashboard/brand" : "/dashboard/creator");
      window.location.assign(destination);
    } catch {
      setGeneralError("An error occurred while creating your account. Please try again.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="my-auto w-full max-w-md p-2 sm:p-4">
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
          Create your account
        </h1>
        <p className="mt-2 text-sm text-[#777187]">
          Join Yinstatop to apply for campaigns or collaborate with creators.
        </p>
      </div>

      <div className="mt-6">
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#625B73]">
          I want to join as a
        </label>
        <div className="mt-2 flex rounded-xl border border-purple-100 bg-[#FCFAFF] p-1">
          <button
            type="button"
            onClick={() => setRole("creator")}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
              role === "creator"
                ? "bg-[#7545ED] text-white shadow-sm"
                : "text-[#625B73] hover:text-[#7545ED]"
            }`}
          >
            Creator
          </button>
          <button
            type="button"
            onClick={() => setRole("brand")}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
              role === "brand"
                ? "bg-[#7545ED] text-white shadow-sm"
                : "text-[#625B73] hover:text-[#7545ED]"
            }`}
          >
            Brand
          </button>
          {fieldErrors.role && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.role}</p>
          )}
        </div>
      </div>

      {role === "creator" && <aside className="mt-5 rounded-xl border border-purple-100 bg-[#FCFAFF] p-3 text-left text-xs leading-5 text-[#777187]">Instagram analytics are optional. Create your Yinstatop Creator account first, then connect Instagram from Creator Settings whenever you are ready. Meta may ask you to select the business portfolio that owns your professional account. Yinstatop never receives your Instagram password.</aside>}
      {searchParams.get("email") === "verification_sent" && <p role="status" className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">Check your inbox for a verification link to finish creating your Yinstatop account.</p>}
      {searchParams.get("email") === "verification_invalid" && <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">That verification link is invalid, expired, or already used. Request a new verification link or sign in to your Yinstatop account.</p>}
      {searchParams.get("email") === "verification_error" && <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">We could not finish email verification. Please try the link again or sign in to your Yinstatop account.</p>}

      {generalError && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {generalError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <input type="hidden" name="role" value={role} />
        <div>
          <label
            htmlFor="name"
            className="block text-xs font-semibold uppercase tracking-wider text-[#625B73]"
          >
            Full name / Brand name
          </label>
          <input
            id="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={role === "brand" ? "Acme Studio" : "Aarushi Verma"}
            className="mt-1.5 w-full rounded-xl border border-purple-100 px-4 py-2.5 text-sm text-[#171326] outline-none placeholder:text-[#A89EB8] focus:border-[#7545ED] focus:ring-2 focus:ring-purple-100"
          />
          {fieldErrors.name && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>
          )}
        </div>

        <div>
          <label htmlFor="profileInfo" className="block text-xs font-semibold uppercase tracking-wider text-[#625B73]">
            {role === "brand" ? "Website or industry" : "Social profile or niche"} <span className="font-normal normal-case tracking-normal">(optional)</span>
          </label>
          <input
            id="profileInfo"
            type="text"
            value={profileInfo}
            onChange={(e) => setProfileInfo(e.target.value)}
            placeholder={role === "brand" ? "example.com or Beauty" : "@yourhandle or Fashion"}
            className="mt-1.5 w-full rounded-xl border border-purple-100 px-4 py-2.5 text-sm text-[#171326] outline-none placeholder:text-[#A89EB8] focus:border-[#7545ED] focus:ring-2 focus:ring-purple-100"
          />
          {role === "creator" && <p className="mt-1 text-xs text-[#898397]">Optional. Add an Instagram @username or profile URL. Manually submitted links are labeled unverified and do not provide analytics.</p>}
          {fieldErrors.profileInfo && <p className="mt-1 text-xs text-red-600">{fieldErrors.profileInfo}</p>}
        </div>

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
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
            className="mt-1.5 w-full rounded-xl border border-purple-100 px-4 py-2.5 text-sm text-[#171326] outline-none placeholder:text-[#A89EB8] focus:border-[#7545ED] focus:ring-2 focus:ring-purple-100"
          />
          {fieldErrors.email && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
          )}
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
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="mt-1.5 w-full rounded-xl border border-purple-100 px-4 py-2.5 text-sm text-[#171326] outline-none placeholder:text-[#A89EB8] focus:border-[#7545ED] focus:ring-2 focus:ring-purple-100"
          />
          {fieldErrors.password && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="confirmPassword"
            className="block text-xs font-semibold uppercase tracking-wider text-[#625B73]"
          >
            Confirm Password
          </label>
          <input
            id="confirmPassword"
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password"
            className="mt-1.5 w-full rounded-xl border border-purple-100 px-4 py-2.5 text-sm text-[#171326] outline-none placeholder:text-[#A89EB8] focus:border-[#7545ED] focus:ring-2 focus:ring-purple-100"
          />
          {fieldErrors.confirmPassword && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.confirmPassword}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#7545ED] px-4 text-sm font-semibold text-white shadow-md shadow-purple-200 transition hover:bg-[#6535DD] disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
        >
          {isPending ? "Creating account..." : "Create account & continue"}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-[#898397]">
        Already have an account?{" "}
        <Link
          href={`/login${callbackUrl ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ""}`}
          className="font-semibold text-[#7545ED] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function SignupPage() {
  return (
    <main className="auth-shell relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 sm:px-6">
      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-2xl border border-[var(--color-rule)] bg-white shadow-[0_16px_48px_-38px_rgba(32,33,42,.3)] lg:min-h-[720px] lg:grid-cols-[.9fr_1fr]">
        <aside className="relative hidden border-r border-[var(--color-rule)] bg-[#f4f3f8] p-10 lg:flex lg:flex-col lg:justify-between lg:p-12">
          <div className="relative">
            <p className="eyebrow">A workspace for both sides</p>
            <h2 className="mt-6 max-w-sm text-4xl font-semibold leading-[1.08] tracking-[-0.055em] text-[var(--color-ink)]">Start your workspace.</h2>
            <p className="mt-5 max-w-sm text-base leading-7 text-[var(--color-muted)]">Join as a creator to apply for campaigns, or as a brand to find creators and publish briefs.</p>
          </div>
        </aside>
        <div className="flex items-center justify-center p-5 sm:p-8 lg:p-10">
          <Suspense fallback={<div className="h-[680px] w-full max-w-md animate-pulse rounded-2xl bg-[var(--color-paper-2)]" />}>
            <SignupForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
