import { applicationOrigin } from "../app-origin";

export async function sendEmailVerification(email: string, token: string) {
  if (process.env.YINSTATOP_STAGING_MODE === "1") {
    const allowedRecipient = process.env.STAGING_EMAIL_ALLOWLIST?.trim().toLowerCase();
    if (!allowedRecipient || email.trim().toLowerCase() !== allowedRecipient) {
      throw new Error("Staging email is restricted to the authorized test recipient");
    }
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.AUTH_FROM_EMAIL;
  if (!apiKey || !from || !process.env.APP_URL) throw new Error("Email verification is not configured");
  const base = applicationOrigin();
  const link = new URL("/verify-email", base);
  link.searchParams.set("token", token);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Verify your Yinstatop email",
      text: `Verify your email address to finish creating your Yinstatop Creator account: ${link.toString()}\n\nThis link expires in 24 hours. If you did not start this signup, you can ignore this email.`,
    }),
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Email verification delivery failed");
}

export async function sendEmailLoginCode(email: string, code: string) {
  if (process.env.YINSTATOP_STAGING_MODE === "1") {
    const allowedRecipient = process.env.STAGING_EMAIL_ALLOWLIST?.trim().toLowerCase();
    if (!allowedRecipient || email.trim().toLowerCase() !== allowedRecipient) {
      throw new Error("Staging email is restricted to the authorized test recipient");
    }
  }
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.AUTH_FROM_EMAIL;
  if (!apiKey || !from) throw new Error("Email login delivery is not configured");
  if (process.env.YINSTATOP_STAGING_MODE !== "1" && process.env.EMAIL_OTP_ENABLED !== "1") {
    throw new Error("Email login delivery has not been enabled");
  }
  const senderDomain = from.match(/@([^>\s]+)>?$/)?.[1]?.toLowerCase();
  if (process.env.YINSTATOP_STAGING_MODE !== "1" && (!senderDomain || senderDomain === "resend.dev")) {
    throw new Error("Production email login requires a sender on a Yinstatop verified domain");
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Your Yinstatop sign-in code",
      text: `Your Yinstatop sign-in code is ${code}. It expires in five minutes. If you did not request it, you can ignore this email.`,
    }),
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  if (!response.ok) {
    throw Object.assign(new Error("Email login delivery failed"), { code: `RESEND_HTTP_${response.status}` });
  }
}
