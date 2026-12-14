import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasSameOrigin } from "@/lib/auth/csrf";
import { normalizeEmail, isValidEmail } from "@/lib/auth/validation";
import { hasEmailDeliveryConfiguration, sendEmailLoginCode } from "@/lib/auth/email";
import { consumeOtpRateLimit, requestIp } from "@/lib/auth/email-otp";
import { logAuthActionFailure } from "@/lib/auth/diagnostics";
import { EMAIL_OTP_RESEND_COOLDOWN_MS, EMAIL_OTP_TTL_MS, generateEmailOtp, isEmailOtpResendReady, makeEmailOtpMac } from "@/lib/auth/email-otp-crypto";

export const runtime = "nodejs";
const generic = { success: true, message: "If this address has an eligible account, a sign-in code will be sent." };

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(typeof body?.email === "string" ? body.email : "");
  if (!isValidEmail(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  if (!hasEmailDeliveryConfiguration() || !process.env.AUTH_SECRET || (process.env.YINSTATOP_STAGING_MODE !== "1" && process.env.EMAIL_OTP_ENABLED !== "1")) {
    return NextResponse.json({ error: "Email sign-in is temporarily unavailable." }, { status: 503 });
  }
  const response = NextResponse.json(generic);
  let phase = "rate_limit";
  try {
    const [emailAllowed, ipAllowed] = await Promise.all([
      consumeOtpRateLimit("request-email", email, 5),
      consumeOtpRateLimit("request-ip", requestIp(request.headers), 20),
    ]);
    if (!emailAllowed || !ipAllowed) return response;
    phase = "account_lookup";
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, mustVerifyEmail: true } });
    if (!user || user.mustVerifyEmail) return response;
    const code = generateEmailOtp();
    const id = randomUUID();
    phase = "challenge_creation";
    const created = await prisma.$transaction(async (tx) => {
      const now = new Date();
      await tx.emailOtpChallenge.deleteMany({ where: { expiresAt: { lt: new Date(now.getTime() - 24 * 60 * 60_000) } } });
      const previous = await tx.emailOtpChallenge.findFirst({ where: { email }, orderBy: { createdAt: "desc" } });
      if (previous && !isEmailOtpResendReady(previous.createdAt, now)) return false;
      await tx.emailOtpChallenge.updateMany({ where: { email, consumedAt: null }, data: { consumedAt: now } });
      await tx.emailOtpChallenge.create({
        data: {
          id, email, codeMac: makeEmailOtpMac(process.env.AUTH_SECRET!, id, email, code), userId: user.id,
          expiresAt: new Date(now.getTime() + EMAIL_OTP_TTL_MS), resendAvailableAt: new Date(now.getTime() + EMAIL_OTP_RESEND_COOLDOWN_MS),
        },
      });
      return true;
    }, { isolationLevel: "Serializable" });
    if (!created) return response;
    phase = "delivery";
    await sendEmailLoginCode(email, code);
  } catch (error) {
    logAuthActionFailure("email_code_request", phase, error);
    if (phase !== "delivery" && !(error && typeof error === "object" && "code" in error && error.code === "P2034")) {
      return NextResponse.json({ error: "Email sign-in is temporarily unavailable." }, { status: 503 });
    }
  }
  return response;
}
