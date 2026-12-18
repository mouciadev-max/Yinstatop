import { createHash } from "node:crypto";
import { applicationOrigin } from "../app-origin";

type EmailConfiguration =
  | { provider: "brevo"; apiKey: string; sender: { email: string; name: string } }
  | { provider: "resend"; apiKey: string; from: string };

type TransactionalEmail = { to: string; subject: string; text: string; idempotencyKey: string };
type EmailAcceptance = { status: "accepted" | "duplicate"; messageId?: string };

function emailConfiguration(): EmailConfiguration | null {
  const provider = process.env.EMAIL_PROVIDER?.trim().toLowerCase() || "resend";
  if (provider === "brevo") {
    const apiKey = process.env.BREVO_API_KEY?.trim();
    const email = process.env.BREVO_SENDER_EMAIL?.trim();
    const name = process.env.BREVO_SENDER_NAME?.trim();
    if (!apiKey || !email || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || !name) return null;
    return { provider, apiKey, sender: { email, name } };
  }
  if (provider !== "resend") return null;
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.AUTH_FROM_EMAIL?.trim();
  const domain = from?.match(/@([^>\s]+)>?$/)?.[1]?.toLowerCase();
  if (!apiKey || !from || !domain || (domain === "resend.dev" && process.env.YINSTATOP_STAGING_MODE !== "1")) return null;
  return { provider, apiKey, from };
}

export function hasEmailDeliveryConfiguration() {
  return emailConfiguration() !== null;
}

export function isEmailOtpEnabled() {
  return process.env.YINSTATOP_STAGING_MODE === "1" || ["1", "true"].includes(process.env.EMAIL_OTP_ENABLED?.trim().toLowerCase() ?? "");
}

function emailError(code: string, message = "Transactional email service could not confirm acceptance") {
  return Object.assign(new Error(message), { code });
}

function assertAllowedRecipient(email: string) {
  if (process.env.YINSTATOP_STAGING_MODE !== "1") return;
  const allowed = (process.env.STAGING_EMAIL_ALLOWLIST ?? "").split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  // Local beta can explicitly authorize multiple test inboxes. Staging retains its single-recipient restriction.
  if (!allowed.includes(email.trim().toLowerCase()) || (allowed.length !== 1 && process.env.YINSTATOP_LOCAL_ONLY !== "1")) {
    throw emailError("EMAIL_RECIPIENT_NOT_ALLOWED", "Staging email is restricted to the authorized test recipient");
  }
}

/** One UUID per committed challenge, including across requests or server instances. */
function verificationMessageKey(token: string) {
  const bytes = createHash("sha256").update("signup-email:").update(token).digest();
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

async function sendTransactionalEmail(message: TransactionalEmail): Promise<EmailAcceptance> {
  assertAllowedRecipient(message.to);
  const config = emailConfiguration();
  if (!config) throw emailError("EMAIL_PROVIDER_NOT_CONFIGURED");

  const endpoint = config.provider === "brevo" ? "https://api.brevo.com/v3/smtp/email" : "https://api.resend.com/emails";
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
  const body = config.provider === "brevo"
    ? { sender: config.sender, to: [{ email: message.to }], subject: message.subject, textContent: message.text, headers: { idempotencyKey: message.idempotencyKey } }
    : { from: config.from, to: [message.to], subject: message.subject, text: message.text };
  if (config.provider === "brevo") headers["api-key"] = config.apiKey;
  else {
    headers.Authorization = `Bearer ${config.apiKey}`;
    headers["Idempotency-Key"] = message.idempotencyKey;
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST", headers, body: JSON.stringify(body),
      signal: AbortSignal.timeout(12_000), redirect: "error", cache: "no-store",
    });
  } catch {
    // A timed-out POST may have been accepted. Never retry or switch providers automatically.
    throw emailError(`${config.provider.toUpperCase()}_DELIVERY_UNCONFIRMED`);
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    if (config.provider === "brevo" && response.status === 400 && result?.code === "duplicate_parameter") {
      console.info("[auth-email] Brevo suppressed a duplicate request.");
      return { status: "duplicate" };
    }
    if (config.provider === "brevo" && (response.status === 402 || result?.code === "not_enough_credits")) throw emailError("BREVO_QUOTA_EXCEEDED");
    if (config.provider === "brevo" && result?.code === "account_under_validation") throw emailError("BREVO_ACCOUNT_UNDER_VALIDATION");
    // Keep diagnostics free of provider response bodies, addresses and credentials.
    throw emailError(`${config.provider.toUpperCase()}_HTTP_${response.status}`);
  }
  const messageId = config.provider === "brevo" ? result?.messageId : result?.id;
  console.info(`[auth-email] ${config.provider} accepted a transactional request (HTTP ${response.status}).`);
  return { status: "accepted", ...(typeof messageId === "string" ? { messageId } : {}) };
}

export async function sendEmailVerification(email: string, token: string) {
  const link = new URL("/verify-email", applicationOrigin());
  link.searchParams.set("token", token);
  return sendTransactionalEmail({
    to: email,
    subject: "Verify your Yinstatop email",
    text: `Verify your email address to finish setting up your Yinstatop account: ${link.toString()}\n\nThis link expires in 24 hours. If you did not start this signup, you can ignore this email.`,
    idempotencyKey: verificationMessageKey(token),
  });
}

export async function sendEmailLoginCode(email: string, code: string, challengeId: string) {
  if (!isEmailOtpEnabled()) throw emailError("EMAIL_OTP_DISABLED");
  return sendTransactionalEmail({
    to: email,
    subject: "Your Yinstatop sign-in code",
    text: `Your Yinstatop sign-in code is ${code}. It expires in five minutes. If you did not request it, you can ignore this email.`,
    idempotencyKey: challengeId,
  });
}
