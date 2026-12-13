import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const EMAIL_OTP_TTL_MS = 5 * 60_000;
export const EMAIL_OTP_RESEND_COOLDOWN_MS = 60_000;
export const EMAIL_OTP_MAX_ATTEMPTS = 5;

export function generateEmailOtp() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function makeEmailOtpMac(secret: string, challengeId: string, email: string, code: string) {
  return createHmac("sha256", secret).update(`yinstatop:email-otp:v1:${challengeId}:${email}:${code}`).digest("hex");
}

export function verifyEmailOtpMac(secret: string, challengeId: string, email: string, code: string, expectedHex: string) {
  if (!/^\d{6}$/.test(code) || !/^[a-f\d]{64}$/i.test(expectedHex)) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const supplied = Buffer.from(makeEmailOtpMac(secret, challengeId, email, code), "hex");
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

export function isEmailOtpUsable(input: { expiresAt: Date; attempts: number }, now = new Date()) {
  return input.expiresAt > now && input.attempts < EMAIL_OTP_MAX_ATTEMPTS;
}

export function isEmailOtpResendReady(createdAt: Date, now = new Date()) {
  return createdAt.getTime() + EMAIL_OTP_RESEND_COOLDOWN_MS <= now.getTime();
}
