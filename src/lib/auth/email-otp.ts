import { createHmac } from "node:crypto";
import { prisma } from "@/lib/prisma";

declare global { var emailOtpRateLimitCleanupAt: number | undefined; }

export function otpMac(value: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("Authentication unavailable");
  return createHmac("sha256", secret).update(`yinstatop:email-otp:v1:${value}`).digest("hex");
}

export function requestIp(headers: Headers) {
  // The hosting proxy must overwrite x-real-ip or append the true remote address last in x-forwarded-for.
  const forwarded = headers.get("x-forwarded-for")?.split(",").map((v) => v.trim()).filter(Boolean);
  return headers.get("x-real-ip")?.trim() || forwarded?.at(-1) || "unknown";
}

export async function consumeOtpRateLimit(scope: string, subject: string, max: number) {
  const key = otpMac(`rate:${scope}:${subject}`);
  const now = new Date();
  const windowStart = new Date(Math.floor(now.getTime() / 3_600_000) * 3_600_000);
  const row = await prisma.authOtpRateLimit.upsert({
    where: { key_windowStart: { key, windowStart } },
    create: { key, windowStart, count: 1 },
    update: { count: { increment: 1 } },
    select: { count: true },
  });
  if (!globalThis.emailOtpRateLimitCleanupAt || globalThis.emailOtpRateLimitCleanupAt < now.getTime() - 60 * 60_000) {
    globalThis.emailOtpRateLimitCleanupAt = now.getTime();
    void prisma.authOtpRateLimit.deleteMany({ where: { windowStart: { lt: new Date(now.getTime() - 48 * 60 * 60_000) } } }).catch(() => {});
  }
  return row.count <= max;
}
