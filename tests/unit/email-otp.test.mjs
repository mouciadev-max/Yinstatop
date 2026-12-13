import test from "node:test";
import assert from "node:assert/strict";
import {
  EMAIL_OTP_MAX_ATTEMPTS,
  EMAIL_OTP_RESEND_COOLDOWN_MS,
  EMAIL_OTP_TTL_MS,
  generateEmailOtp,
  isEmailOtpResendReady,
  isEmailOtpUsable,
  makeEmailOtpMac,
  verifyEmailOtpMac,
} from "../../src/lib/auth/email-otp-crypto.ts";

test("email OTP is a cryptographically generated six digit code", () => {
  for (let i = 0; i < 100; i += 1) assert.match(generateEmailOtp(), /^\d{6}$/);
});

test("stored HMAC is keyed and bound to challenge id, email, and code", () => {
  const secret = "test-only-key";
  const mac = makeEmailOtpMac(secret, "challenge-a", "creator@example.invalid", "012345");
  assert.equal(mac.length, 64);
  assert.equal(verifyEmailOtpMac(secret, "challenge-a", "creator@example.invalid", "012345", mac), true);
  assert.equal(verifyEmailOtpMac(secret, "challenge-b", "creator@example.invalid", "012345", mac), false);
  assert.equal(verifyEmailOtpMac(secret, "challenge-a", "other@example.invalid", "012345", mac), false);
  assert.equal(verifyEmailOtpMac(secret, "challenge-a", "creator@example.invalid", "012346", mac), false);
  assert.equal(verifyEmailOtpMac(secret, "challenge-a", "creator@example.invalid", "nope", mac), false);
});

test("OTP usability rejects expiration and five exhausted attempts", () => {
  const now = new Date("2026-12-01T00:00:00.000Z");
  assert.equal(isEmailOtpUsable({ expiresAt: new Date(now.getTime() + EMAIL_OTP_TTL_MS), attempts: 0 }, now), true);
  assert.equal(isEmailOtpUsable({ expiresAt: now, attempts: 0 }, now), false);
  assert.equal(isEmailOtpUsable({ expiresAt: new Date(now.getTime() + 60_000), attempts: EMAIL_OTP_MAX_ATTEMPTS }, now), false);
});

test("resend is blocked until the full sixty-second cooldown elapses", () => {
  const now = new Date("2026-12-01T00:00:00.000Z");
  const createdAt = new Date(now.getTime() - EMAIL_OTP_RESEND_COOLDOWN_MS);
  assert.equal(isEmailOtpResendReady(createdAt, now), true);
  assert.equal(isEmailOtpResendReady(new Date(createdAt.getTime() + 1), now), false);
});
