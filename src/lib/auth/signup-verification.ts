import { createHash, randomBytes } from "node:crypto";

export const SIGNUP_VERIFICATION_TTL_MS = 24 * 60 * 60_000;
export const SIGNUP_VERIFICATION_COOLDOWN_MS = 60_000;

export function hashSignupVerificationToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createSignupVerification(now = new Date()) {
  const token = randomBytes(32).toString("hex");
  return {
    token,
    record: {
      id: hashSignupVerificationToken(token),
      expiresAt: new Date(now.getTime() + SIGNUP_VERIFICATION_TTL_MS),
      createdAt: now,
    },
  };
}
