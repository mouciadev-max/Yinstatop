import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasSameOrigin } from "@/lib/auth/csrf";
import { getSafeCallbackUrl, normalizeEmail } from "@/lib/auth/validation";
import { createSession } from "@/lib/auth/session";
import { consumeOtpRateLimit, requestIp } from "@/lib/auth/email-otp";
import { isEmailOtpUsable, verifyEmailOtpMac } from "@/lib/auth/email-otp-crypto";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(typeof body?.email === "string" ? body.email : "");
  const code = typeof body?.code === "string" ? body.code : "";
  try {
    const [emailAllowed, ipAllowed] = await Promise.all([
      consumeOtpRateLimit("verify-email", email, 10),
      consumeOtpRateLimit("verify-ip", requestIp(request.headers), 30),
    ]);
    if (!emailAllowed || !ipAllowed) return NextResponse.json({ error: "The code is invalid or expired." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Sign-in is temporarily unavailable." }, { status: 503 });
  }
  if (!/^\d{6}$/.test(code)) return NextResponse.json({ error: "The code is invalid or expired." }, { status: 400 });
  const now = new Date();
  try {
    const challenge = await prisma.emailOtpChallenge.findFirst({
      where: { email, consumedAt: null, expiresAt: { gt: now }, attempts: { lt: 5 } },
      orderBy: { createdAt: "desc" },
    });
    if (!challenge || !isEmailOtpUsable(challenge, now)) return NextResponse.json({ error: "The code is invalid or expired." }, { status: 400 });
    const secret = process.env.AUTH_SECRET;
    if (!secret) return NextResponse.json({ error: "Sign-in is temporarily unavailable." }, { status: 503 });
    const valid = verifyEmailOtpMac(secret, challenge.id, email, code, challenge.codeMac);
    const consumed = await prisma.$transaction(async (tx) => {
      const advanced = await tx.emailOtpChallenge.updateMany({
        where: { id: challenge.id, consumedAt: null, expiresAt: { gt: now }, attempts: { lt: 5 } },
        data: { attempts: { increment: 1 } },
      });
      if (!advanced.count || !valid || !challenge.userId) return false;
      const won = await tx.emailOtpChallenge.updateMany({ where: { id: challenge.id, consumedAt: null }, data: { consumedAt: now } });
      return won.count === 1;
    });
    if (!consumed || !challenge.userId) return NextResponse.json({ error: "The code is invalid or expired." }, { status: 400 });
    const user = await prisma.user.findUnique({ where: { id: challenge.userId }, select: { id: true, email: true, role: true, mustVerifyEmail: true } });
    if (!user || user.email !== email || user.mustVerifyEmail) return NextResponse.json({ error: "The code is invalid or expired." }, { status: 400 });
    const verifiedAt = new Date();
    await prisma.emailVerificationState.upsert({
      where: { userId: user.id },
      create: { id: randomUUID(), userId: user.id, verifiedAt },
      update: { verifiedAt },
    });
    await createSession({id:user.id,email:user.email,role:user.role});
    const redirectUrl = getSafeCallbackUrl(typeof body?.callbackUrl === "string" ? body.callbackUrl : undefined, user.role);
    return NextResponse.json({ success: true, redirectUrl });
  } catch {
    return NextResponse.json({ error: "Sign-in is temporarily unavailable." }, { status: 503 });
  }
}
