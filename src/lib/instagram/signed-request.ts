import { createHash, createHmac, timingSafeEqual } from "node:crypto";
export type SignedInstagramRequest = { user_id?: string; algorithm?: string; issued_at?: number; requestId?: string };
export function parseInstagramSignedRequest(input: string | undefined, secret: string | undefined): SignedInstagramRequest | null {
  if (!input || input.length > 16384 || !secret) return null;
  const parts = input.split("."); if (parts.length !== 2) return null;
  const [encodedSignature, encodedPayload] = parts;
  try {
    const expected = createHmac("sha256", secret).update(encodedPayload).digest();
    const supplied = Buffer.from(encodedSignature, "base64url");
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected) || supplied.toString("base64url") !== encodedSignature) return null;
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as SignedInstagramRequest;
    return payload.algorithm === "HMAC-SHA256" && typeof payload.user_id === "string" && payload.user_id ? { ...payload, requestId: createHash("sha256").update(encodedSignature).digest("hex") } : null;
  } catch { return null; }
}
