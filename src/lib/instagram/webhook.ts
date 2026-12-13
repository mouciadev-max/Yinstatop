import { createHmac, timingSafeEqual } from "node:crypto";

const SIGNATURE_PATTERN = /^sha256=([a-f\d]{64})$/i;

function constantTimeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function validWebhookVerificationToken(candidate: string | null, expected: string | undefined): boolean {
  return Boolean(candidate && expected && constantTimeEqual(candidate, expected));
}

export function isWebhookVerificationTokenFormat(token: string | undefined): boolean {
  return Boolean(token && /^[a-f\d]{64}$/i.test(token));
}

export function verifyMetaWebhookChallenge(
  params: URLSearchParams,
  expectedToken: string | undefined,
): { status: 200; challenge: string } | { status: 403 | 503 } {
  if (!isWebhookVerificationTokenFormat(expectedToken)) return { status: 503 };
  const mode = params.get("hub.mode");
  const candidate = params.get("hub.verify_token");
  const challenge = params.get("hub.challenge");
  if (
    mode !== "subscribe" ||
    !validWebhookVerificationToken(candidate, expectedToken) ||
    challenge === null || challenge.length === 0 || challenge.length > 1024
  ) return { status: 403 };
  return { status: 200, challenge };
}

export function validMetaWebhookSignature(
  rawBody: Uint8Array,
  signatureHeader: string | null,
  appSecret: string | undefined,
): boolean {
  if (!appSecret || !signatureHeader) return false;
  const match = SIGNATURE_PATTERN.exec(signatureHeader);
  if (!match) return false;
  const actual = Buffer.from(match[1], "hex");
  const expected = createHmac("sha256", appSecret).update(rawBody).digest();
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function isMetaWebhookEvent(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const body = value as { object?: unknown; entry?: unknown };
  return typeof body.object === "string" && body.object.length > 0 && Array.isArray(body.entry);
}

export const META_WEBHOOK_MAX_BYTES = 1024 * 1024;
