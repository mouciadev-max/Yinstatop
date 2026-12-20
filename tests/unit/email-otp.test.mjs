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
import { createSignupVerification, hashSignupVerificationToken, SIGNUP_VERIFICATION_TTL_MS } from "../../src/lib/auth/signup-verification.ts";
import { hasEmailDeliveryConfiguration, isEmailOtpEnabled, sendEmailLoginCode, sendEmailVerification } from "../../src/lib/auth/email.ts";
import { applicationOrigin, configuredApplicationOrigin } from "../../src/lib/app-origin.ts";
import { hasSameOrigin } from "../../src/lib/auth/csrf.ts";
import { normalizeEmail } from "../../src/lib/auth/validation.ts";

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

test("signup verification stores a unique digest with a 24-hour expiry", () => {
  const now = new Date("2026-12-14T00:00:00.000Z");
  const { token, record } = createSignupVerification(now);
  assert.match(token, /^[a-f0-9]{64}$/);
  assert.notEqual(record.id, token);
  assert.equal(record.id, hashSignupVerificationToken(token));
  assert.equal(record.createdAt, now);
  assert.equal(record.expiresAt.getTime() - now.getTime(), SIGNUP_VERIFICATION_TTL_MS);
  assert.notEqual(createSignupVerification(now).record.id, record.id);
});

const brevoEnvironment = {
  EMAIL_PROVIDER: "brevo", BREVO_API_KEY: "unit-test-brevo-key", BREVO_SENDER_EMAIL: "sender@example.test", BREVO_SENDER_NAME: "Yinstatop",
  RESEND_API_KEY: "unit-test-resend-key", AUTH_FROM_EMAIL: "sender@example.test", EMAIL_OTP_ENABLED: "true",
  APP_URL: "https://app.example.test", YINSTATOP_STAGING_MODE: "", YINSTATOP_LOCAL_ONLY: "", STAGING_EMAIL_ALLOWLIST: "",
  VERCEL: "", VERCEL_ENV: "", NODE_ENV: "production",
};

async function withEnvironment(values, run) {
  const previous = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;
  Object.assign(process.env, values);
  try { await run(); }
  finally {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("Brevo uses server-side sender configuration, stable per-challenge UUIDs and exact alias recipients", async () => {
  await withEnvironment(brevoEnvironment, async () => {
    const requests = [];
    globalThis.fetch = async (url, init) => {
      requests.push({ url, headers: init.headers, body: JSON.parse(init.body) });
      return Response.json({ messageId: "isolated-message" }, { status: 201 });
    };
    assert.equal(hasEmailDeliveryConfiguration(), true);
    assert.equal(isEmailOtpEnabled(), true);
    const creator = normalizeEmail(" Creator+One@example.test ");
    const brand = normalizeEmail("Creator+Two@example.test");
    assert.notEqual(creator, brand);
    assert.equal((await sendEmailVerification(creator, "verification-a")).status, "accepted");
    await sendEmailVerification(creator, "verification-a");
    await sendEmailVerification(brand, "verification-b");
    const challengeId = "11111111-2222-4333-8444-555555555555";
    await sendEmailLoginCode(brand, "012345", challengeId);
    assert.ok(requests.every((request) => request.url === "https://api.brevo.com/v3/smtp/email" && request.headers["api-key"] === brevoEnvironment.BREVO_API_KEY));
    assert.deepEqual(requests[0].body.sender, { email: brevoEnvironment.BREVO_SENDER_EMAIL, name: "Yinstatop" });
    assert.deepEqual(requests[0].body.to, [{ email: creator }]);
    assert.match(requests[0].body.textContent, /https:\/\/app\.example\.test\/verify-email\?token=verification-a/);
    assert.match(requests[0].body.headers.idempotencyKey, /^[0-9a-f-]{36}$/);
    assert.equal(requests[0].body.headers.idempotencyKey, requests[1].body.headers.idempotencyKey);
    assert.notEqual(requests[0].body.headers.idempotencyKey, requests[2].body.headers.idempotencyKey);
    assert.equal(requests[3].body.headers.idempotencyKey, challengeId);
    assert.match(requests[3].body.textContent, /012345/);
  });
});

test("Brevo quota, rate limit, permissions, timeout and duplicate responses never trigger Resend or automatic retries", async () => {
  await withEnvironment(brevoEnvironment, async () => {
    let calls = 0;
    for (const [status, code, expected] of [[401, "unauthorized", "BREVO_HTTP_401"], [403, "permission_denied", "BREVO_HTTP_403"], [400, "not_enough_credits", "BREVO_QUOTA_EXCEEDED"], [429, "", "BREVO_HTTP_429"], [503, "", "BREVO_HTTP_503"]]) {
      globalThis.fetch = async (url) => {
        calls++;
        assert.equal(url, "https://api.brevo.com/v3/smtp/email");
        return Response.json({ code, message: "private-provider-details" }, { status });
      };
      await assert.rejects(sendEmailVerification("recipient@example.test", "verification-a"), { code: expected });
    }
    globalThis.fetch = async () => { calls++; throw new Error("private-provider-details"); };
    await assert.rejects(sendEmailVerification("recipient@example.test", "verification-a"), { code: "BREVO_DELIVERY_UNCONFIRMED" });
    globalThis.fetch = async () => { calls++; return Response.json({ code: "duplicate_parameter" }, { status: 400 }); };
    assert.deepEqual(await sendEmailVerification("recipient@example.test", "verification-a"), { status: "duplicate" });
    assert.equal(calls, 7);
    process.env.BREVO_API_KEY = "";
    assert.equal(hasEmailDeliveryConfiguration(), false);
    await assert.rejects(sendEmailVerification("recipient@example.test", "verification-a"), { code: "EMAIL_PROVIDER_NOT_CONFIGURED" });
    assert.equal(calls, 7);
    process.env.EMAIL_PROVIDER = "resend";
    globalThis.fetch = async (url, init) => {
      assert.equal(url, "https://api.resend.com/emails");
      assert.ok(init.headers["Idempotency-Key"]);
      return Response.json({ id: "isolated-message" });
    };
    assert.equal((await sendEmailVerification("recipient@example.test", "verification-a")).status, "accepted");
  });
});

test("Vercel preview uses its exact branch and deployment hosts without trusting foreign or cross-alias origins", async () => {
  const branch = "https://project-git-feature-team.vercel.app";
  const deployment = "https://project-build-team.vercel.app";
  const production = "https://project.vercel.app";
  const env = { NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "preview", VERCEL_BRANCH_URL: new URL(branch).hostname, VERCEL_URL: new URL(deployment).hostname, APP_URL: production };
  await withEnvironment(env, async () => {
    const request = (url, origin) => ({ url: `${url}/api/auth/email-code/request`, headers: new Headers({ origin }) });
    assert.equal(configuredApplicationOrigin()?.origin, branch);
    assert.equal(applicationOrigin(`${deployment}/login`).origin, deployment);
    assert.equal(hasSameOrigin(request(branch, branch)), true);
    assert.equal(hasSameOrigin(request(deployment, deployment)), true);
    assert.equal(hasSameOrigin(request(branch, production)), false);
    assert.equal(hasSameOrigin(request(branch, deployment)), false);
    assert.equal(hasSameOrigin(request("https://other.vercel.app", "https://other.vercel.app")), false);
    assert.equal(hasSameOrigin(request(branch, "null")), false);
    assert.equal(hasSameOrigin(request("http://localhost:3000", branch)), true);
    assert.equal(hasSameOrigin(request("http://localhost:3000", production)), false);
    process.env.VERCEL_ENV = "production";
    assert.equal(configuredApplicationOrigin()?.origin, production);
    assert.equal(hasSameOrigin(request(production, production)), true);
    assert.equal(hasSameOrigin(request(branch, branch)), false);
  });
});

test("explicit persistent Preview hostname replaces a stale branch alias without expanding cross-origin access", async () => {
  const stable = "https://review.example.test";
  const stale = "https://old-git-branch.vercel.app";
  const deployment = "https://new-deployment.vercel.app";
  const production = "https://production.vercel.app";
  await withEnvironment({ NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "preview", VERCEL_BRANCH_URL: new URL(stale).hostname, VERCEL_URL: new URL(deployment).hostname, VERCEL_PROJECT_PRODUCTION_URL: new URL(production).hostname, YINSTATOP_PREVIEW_HOSTNAME: new URL(stable).hostname, APP_URL: stable }, async () => {
    const request = (url, origin) => ({ url: `${url}/api/auth/email-code/request`, headers: new Headers({ origin, "x-forwarded-host": "attacker.example" }) });
    assert.equal(configuredApplicationOrigin()?.origin, stable);
    assert.equal(applicationOrigin(`${stale}/login`).origin, stable);
    assert.equal(applicationOrigin(`${deployment}/login`).origin, deployment);
    assert.equal(hasSameOrigin(request(stable, stable)), true);
    assert.equal(hasSameOrigin(request(stale, stale)), false);
    assert.equal(hasSameOrigin(request(stable, deployment)), false);
    assert.equal(hasSameOrigin(request(deployment, stable)), false);
    assert.equal(hasSameOrigin(request("https://attacker.example", "https://attacker.example")), false);
    assert.equal(hasSameOrigin(request("http://localhost:3000", stable)), true);
    for (const invalid of ["https://review.example.test", "review.example.test/path", "*.example.test", "production.vercel.app", "new-deployment.vercel.app"]) {
      process.env.YINSTATOP_PREVIEW_HOSTNAME = invalid;
      assert.equal(configuredApplicationOrigin()?.origin, deployment);
      assert.equal(hasSameOrigin(request(stable, stable)), false);
    }
    process.env.VERCEL_ENV = "production";
    process.env.APP_URL = production;
    assert.equal(configuredApplicationOrigin()?.origin, production);
  });
});
