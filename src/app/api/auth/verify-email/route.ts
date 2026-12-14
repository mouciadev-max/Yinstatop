import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth/session";
import { hasSameOrigin } from "@/lib/auth/csrf";
import { applicationRedirect, applicationOrigin } from "@/lib/app-origin";
import { hashSignupVerificationToken } from "@/lib/auth/signup-verification";
import { consumeOtpRateLimit, requestIp } from "@/lib/auth/email-otp";
import { verifyPassword } from "@/lib/auth/password";
import { logAuthActionFailure } from "@/lib/auth/diagnostics";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return NextResponse.redirect(applicationRedirect("/signup?email=verification_invalid", request.url));
  const page = new URL("/verify-email", applicationOrigin(request.url));
  page.searchParams.set("token", token);
  return NextResponse.redirect(page);
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  const form = await request.formData().catch(() => null);
  const token = form?.get("token")?.toString();
  const password = form?.get("password");
  const redirect = (path: string) => NextResponse.redirect(applicationRedirect(path, request.url), 303);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return redirect("/verify-email?status=invalid");
  if (typeof password !== "string" || !password || password.length > 128) {
    return redirect(`/verify-email?token=${token}&status=password`);
  }

  let phase = "rate_limit";
  try {
    const tokenHash = hashSignupVerificationToken(token);
    const [tokenAllowed, ipAllowed] = await Promise.all([
      consumeOtpRateLimit("signup-verify-token", tokenHash, 10),
      consumeOtpRateLimit("signup-verify-ip", requestIp(request.headers), 30),
    ]);
    if (!tokenAllowed || !ipAllowed) return redirect("/verify-email?status=invalid");
    phase = "challenge_lookup";
    const existing = await prisma.emailVerification.findUnique({ where: { id: tokenHash }, include: { user: { select: { passwordHash: true, mustVerifyEmail: true } } } });
    if (!existing || existing.expiresAt <= new Date() || !existing.user.mustVerifyEmail) return redirect("/verify-email?status=invalid");

    // Possession of the inbox alone must not activate an account registered with somebody else's password.
    if (!await verifyPassword(password, existing.user.passwordHash)) return redirect(`/verify-email?token=${token}&status=password`);
    phase = "challenge_consume";
    const user = await prisma.$transaction(async (tx) => {
      const claimed = await tx.emailVerification.deleteMany({ where: { id: tokenHash, expiresAt: { gt: new Date() } } });
      if (claimed.count !== 1) return null;
      const verifiedAt = new Date();
      return tx.user.update({
        where: { id: existing.userId },
        data: {
          mustVerifyEmail: false,
          emailVerificationState: { upsert: { create: { id: randomUUID(), verifiedAt }, update: { verifiedAt } } },
        },
        select: { id: true, email: true, role: true },
      });
    });
    if (!user) return redirect("/verify-email?status=invalid");
    phase = "session_creation";
    await createSession(user);
    const destination = user.role === "BRAND" ? "/dashboard/brand?email=verified" : "/dashboard/creator/onboarding?email=verified";
    const response = redirect(destination);
    response.cookies.delete("instagram_signup_pending");
    return response;
  } catch (error) {
    logAuthActionFailure("signup_verification", phase, error);
    return phase === "session_creation" ? redirect("/login?email=verified") : redirect("/verify-email?status=error");
  }
}
