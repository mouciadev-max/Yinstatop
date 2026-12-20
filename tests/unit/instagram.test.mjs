import test from "node:test";
import assert from "node:assert/strict";
import { encryptToken, decryptToken } from "../../src/lib/instagram/encryption.ts";
import { createState, validState, hashState, consumeOAuthStateWithStore, consumeOAuthStateRecordWithStore, OAUTH_STATE_TTL_MS } from "../../src/lib/instagram/state.ts";
import { instagramConfig } from "../../src/lib/instagram/config.ts";
import { getAccountInsights, getMediaInsights, instagramGet, instagramRequestTimeoutMs } from "../../src/lib/instagram/client.ts";
import { readInsightMetric } from "../../src/lib/instagram/metrics.ts";
import { effectiveInstagramStatus } from "../../src/lib/instagram/status.ts";
import { scoreCreator, scoreNormalizedCreator, hasComparableRankingCohort, comparablePercentile } from "../../src/lib/ranking/algorithm.ts";
import { createHmac } from "node:crypto";
import { parseInstagramSignedRequest } from "../../src/lib/instagram/signed-request.ts";
import { shouldUseSecureCookies } from "../../src/lib/auth/cookie-security.ts";
import { hasSameOrigin } from "../../src/lib/auth/csrf.ts";
import { authorizationUrl } from "../../src/lib/instagram/oauth.ts";
import { exchangeUnifiedAuthorizationCode, getUnifiedConnection, UnifiedLoginError } from "../../src/lib/instagram/unified.ts";
import { tokenRenewalAction } from "../../src/lib/instagram/token-lifecycle.ts";
import { instagramSafeRedirect } from "../../src/lib/instagram/redirect.ts";
import { applicationOrigin, applicationRedirect, matchesCanonicalPreviewRequest } from "../../src/lib/app-origin.ts";
import { isMetaCdnAvatarUrl, isTrustedAvatarUrl } from "../../src/lib/images/trusted-avatar-url.ts";
import { canStartInstagramFlow, canCompleteInstagramFlow } from "../../src/lib/instagram/authorization.ts";
import { sendEmailVerification } from "../../src/lib/auth/email.ts";
import { isPublicStagingPath, isStagingAccessAuthorized } from "../../src/lib/staging-access.ts";
import { logInstagramOAuthFailure } from "../../src/lib/instagram/diagnostics.ts";
import { logAuthActionFailure } from "../../src/lib/auth/diagnostics.ts";
import { dashboardForRole, roleSafeDashboardRedirect } from "../../src/lib/auth/authorization.ts";
import { normalizeManualInstagramUrl, manualInstagramUsername, parseManualInstagramEntry } from "../../src/lib/instagram/manual-profile.ts";
import { initialInstagramSyncOutcome } from "../../src/lib/instagram/initial-sync.ts";
import { instagramConnectionNotice } from "../../src/lib/instagram/connection-notice.ts";
import { expectedPreviewDatabase, matchesPreviewDatabase } from "../../src/lib/instagram/preview-database-identity.ts";
import { safeCreatorOnboardingDestination } from "../../src/lib/instagram/onboarding.ts";
import { isVerifiedInstagramMetricSource, VERIFIED_INSTAGRAM_METRIC_SOURCES } from "../../src/lib/ranking/eligibility.ts";
import { evaluateCreatorCampaignEligibility } from "../../src/lib/campaign/eligibility.ts";
import { onlyAvailableMetricUpdates } from "../../src/lib/instagram/partial-sync.ts";
import { validMetaWebhookSignature, validWebhookVerificationToken, isWebhookVerificationTokenFormat, verifyMetaWebhookChallenge, isMetaWebhookEvent } from "../../src/lib/instagram/webhook.ts";
import { redactSensitiveUrlParams } from "../../scripts/redact-sensitive-url-params.mjs";

test("partial Instagram sync updates omit unavailable metrics but preserve valid zero values", () => {
  assert.deepEqual(onlyAvailableMetricUpdates({ followers: 0, reach: null, views: undefined, likes: 15, syncedAt: new Date(0) }), {
    followers: 0,
    likes: 15,
    syncedAt: new Date(0),
  });
});

test("Instagram callback notices require persisted connection status and explain failures", () => {
  assert.equal(instagramConnectionNotice("connected"), null);
  assert.match(instagramConnectionNotice("connected", null), /no linked account/);
  assert.match(instagramConnectionNotice("connected", "CONNECTED"), /synchronization completed/);
  assert.match(instagramConnectionNotice("connected", "REAUTH_REQUIRED"), /authorization again/);
  assert.match(instagramConnectionNotice("permissions_required"), /required permissions/);
  assert.match(instagramConnectionNotice("no_accounts"), /no eligible Instagram accounts/);
  assert.equal(instagramConnectionNotice("__proto__"), null);
});

test("Instagram Preview database identity fails closed on missing and mismatched Neon settings", () => {
  const preview = { VERCEL: "1", VERCEL_ENV: "preview" };
  assert.equal(expectedPreviewDatabase({}), undefined);
  assert.equal(expectedPreviewDatabase({ VERCEL: "1", VERCEL_ENV: "production" }), undefined);
  assert.equal(expectedPreviewDatabase(preview), null);
  const expected = expectedPreviewDatabase({ ...preview, NEON_BETA_BRANCH_ID: "br-beta-example", NEON_BETA_PROJECT_ID: "example-project-123" });
  assert.deepEqual(expected, { database: "neondb", branch: "br-beta-example", project: "example-project-123" });
  assert.equal(matchesPreviewDatabase(expected, expected), true);
  assert.equal(matchesPreviewDatabase(expected, { ...expected, branch: "br-other-example" }), false);
  assert.equal(matchesPreviewDatabase(expected, { ...expected, project: null }), false);
  assert.equal(matchesPreviewDatabase(expected, { ...expected, database: "otherdb" }), false);
  assert.equal(matchesPreviewDatabase(expected, undefined), false);
});

test("manual Instagram profiles normalize handles and links without implying verification", () => {
  assert.equal(normalizeManualInstagramUrl("@creator.name"), "https://www.instagram.com/creator.name/");
  assert.equal(normalizeManualInstagramUrl("@Creator.Name"), "https://www.instagram.com/creator.name/");
  assert.equal(normalizeManualInstagramUrl("https://instagram.com/creator_name"), "https://www.instagram.com/creator_name/");
  assert.equal(normalizeManualInstagramUrl(""), "");
  assert.equal(manualInstagramUsername("https://www.instagram.com/creator.name/"), "creator.name");
  assert.equal(normalizeManualInstagramUrl("http://instagram.com/creator"), null);
  assert.equal(normalizeManualInstagramUrl("https://instagram.com/creator/posts"), null);
  assert.equal(normalizeManualInstagramUrl("https://instagram.com.evil.example/creator"), null);
  assert.equal(normalizeManualInstagramUrl("https://instagram.com/creator?x=1"), null);
  assert.equal(normalizeManualInstagramUrl("invalid handle"), null);
});

test("manual onboarding accepts valid self-reported values and rejects malformed inputs", () => {
  assert.deepEqual(parseManualInstagramEntry("@Creator.Name", 0), {
    username: "creator.name", profileUrl: "https://www.instagram.com/creator.name/", followers: 0,
  });
  assert.deepEqual(parseManualInstagramEntry("creator_name", null), {
    username: "creator_name", profileUrl: "https://www.instagram.com/creator_name/", followers: null,
  });
  assert.equal(parseManualInstagramEntry("bad handle", 5), null);
  assert.equal(parseManualInstagramEntry("creator", -1), null);
  assert.equal(parseManualInstagramEntry("creator", 1.5), null);
  assert.equal(parseManualInstagramEntry("creator", Number.MAX_SAFE_INTEGER), null);
});

test("optional Creator onboarding skip accepts only safe internal destinations", () => {
  assert.equal(safeCreatorOnboardingDestination("/campaigns"), "/campaigns");
  assert.equal(safeCreatorOnboardingDestination(null), "/dashboard/creator");
  assert.equal(safeCreatorOnboardingDestination("//evil.example"), "/dashboard/creator");
  assert.equal(safeCreatorOnboardingDestination("/\\evil.example"), "/dashboard/creator");
  assert.equal(safeCreatorOnboardingDestination("https://evil.example"), "/dashboard/creator");
});

test("initial Instagram synchronization outcomes keep account connection distinct from sync status", () => {
  assert.equal(initialInstagramSyncOutcome({ ok: true, reason: "success" }), "connected");
  assert.equal(initialInstagramSyncOutcome({ ok: true, reason: "partial" }), "partial");
  assert.equal(initialInstagramSyncOutcome({ ok: false, reason: "failed" }), "sync_failed");
  assert.equal(initialInstagramSyncOutcome({ ok: false, reason: "reauth_required" }), "reauthorize");
});

test("only Meta-authorized snapshot sources qualify for verified Creator rankings", () => {
  assert.deepEqual([...VERIFIED_INSTAGRAM_METRIC_SOURCES], ["instagram_login", "meta_unified"]);
  assert.equal(isVerifiedInstagramMetricSource("meta_unified"), true);
  assert.equal(isVerifiedInstagramMetricSource("instagram_login"), true);
  assert.equal(isVerifiedInstagramMetricSource("SELF_REPORTED"), false);
  assert.equal(isVerifiedInstagramMetricSource(null), false);
});

test("campaign requirements allow unverified creators to apply without treating missing metrics as zero", () => {
  const requirements = { minFollowers: 1000, minEngagementRate: 2 };
  assert.deepEqual(evaluateCreatorCampaignEligibility(null, requirements), { verified: false, meetsRequirements: true });
  assert.deepEqual(evaluateCreatorCampaignEligibility({ followers: 500, engagementRate: 4 }, requirements), { verified: true, meetsRequirements: false });
  assert.deepEqual(evaluateCreatorCampaignEligibility({ followers: 1500, engagementRate: 3 }, requirements), { verified: true, meetsRequirements: true });
});

test("OAuth state is unpredictable and only matches the callback cookie", () => {
  const state = createState();
  assert.equal(validState(state, state), true);
  assert.equal(validState(`${state}x`, state), false);
  assert.equal(validState("😀", "x"), false);
  assert.equal(validState(undefined, state), false);
  assert.notEqual(createState(), state);
});

test("OAuth state rejects expiration, invalid and tampered values", () => {
  const state = createState();
  const now = Date.now();
  assert.equal(validState(state, state, new Date(now + OAUTH_STATE_TTL_MS), now), true);
  assert.equal(validState(state, state, new Date(now - 1), now), false);
  assert.equal(validState(`${state.slice(0, -1)}x`, state, new Date(now + 1000), now), false);
  assert.equal(validState("", state, new Date(now + 1000), now), false);
});

test("OAuth state is atomically single use through the state-store contract", async () => {
  const state = createState();
  let record = { id: hashState(state), boundUserId: "creator-1", expiresAt: new Date(Date.now() + 60_000) };
  const store = {
    async deleteMany({ where }) {
      if (!record || record.id !== where.id || record.boundUserId !== where.boundUserId || record.expiresAt <= where.expiresAt.gt) return { count: 0 };
      record.consumed = true;
      const deleted = record;
      record = null;
      return deleted ? { count: 1 } : { count: 0 };
    },
  };
  const results = await Promise.all([
    consumeOAuthStateWithStore(state, "creator-1", new Date(), store),
    consumeOAuthStateWithStore(state, "creator-1", new Date(), store),
  ]);
  assert.equal(results.filter(Boolean).length, 1);
  assert.equal(await consumeOAuthStateWithStore(state, "creator-1", new Date(), store), false);
});

test("OAuth state metadata is returned only to the request that wins the atomic consume", async () => {
  const state = createState();
  let record = { id: hashState(state), boundUserId: "creator-1", authProvider: "META_UNIFIED", configId: "config-test", expiresAt: new Date(Date.now() + 60_000) };
  const store = { async deleteMany({ where }) {
    if (!record || record.id !== where.id || record.boundUserId !== where.boundUserId || record.expiresAt <= where.expiresAt.gt) return { count: 0 };
    record = null;
    return { count: 1 };
  } };
  const read = async (id) => record?.id === id ? { ...record } : null;
  const results = await Promise.all([
    consumeOAuthStateRecordWithStore(state, new Date(), read, store),
    consumeOAuthStateRecordWithStore(state, new Date(), read, store),
  ]);
  assert.equal(results.filter(Boolean).length, 1);
  assert.equal(results.find(Boolean)?.authProvider, "META_UNIFIED");
});

test("Instagram token encryption round-trips and rejects tampering", () => {
  const previous = process.env.INSTAGRAM_TOKEN_ENCRYPTION_KEY;
  process.env.INSTAGRAM_TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
  try {
    const encrypted = encryptToken("controlled-test-access-token");
    assert.notEqual(encrypted, "controlled-test-access-token");
    assert.equal(decryptToken(encrypted), "controlled-test-access-token");
    const parts = encrypted.split(".");
    const tag = Buffer.from(parts[1], "base64url");
    tag[0] ^= 1;
    parts[1] = tag.toString("base64url");
    assert.throws(() => decryptToken(parts.join(".")));
  } finally {
    if (previous === undefined) delete process.env.INSTAGRAM_TOKEN_ENCRYPTION_KEY;
    else process.env.INSTAGRAM_TOKEN_ENCRYPTION_KEY = previous;
  }
});

test("missing Meta credentials disable Instagram without throwing", () => {
  const names = ["INSTAGRAM_APP_ID", "INSTAGRAM_APP_SECRET", "INSTAGRAM_REDIRECT_URI", "INSTAGRAM_API_VERSION", "INSTAGRAM_TOKEN_ENCRYPTION_KEY"];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  for (const name of names) delete process.env[name];
  try { assert.equal(instagramConfig().configured, false); }
  finally { for (const name of names) { if (previous[name] === undefined) delete process.env[name]; else process.env[name] = previous[name]; } }
});

test("HTTPS tunnel origin opts development session cookies into Secure", () => {
  assert.equal(shouldUseSecureCookies({ NODE_ENV: "development", APP_URL: "https://test.invalid" }), true);
  assert.equal(shouldUseSecureCookies({ NODE_ENV: "development", APP_URL: "http://localhost:3000" }), false);
  assert.equal(shouldUseSecureCookies({ NODE_ENV: "production", APP_URL: "http://localhost:3000" }), true);
});

test("Meta signed requests are verified before account deletion callbacks use their user ID", () => {
  const secret = "controlled-test-app-secret";
  const payload = Buffer.from(JSON.stringify({ algorithm: "HMAC-SHA256", user_id: "app-scoped-instagram-id" })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  const signed = `${signature}.${payload}`;
  assert.equal(parseInstagramSignedRequest(signed, secret)?.user_id, "app-scoped-instagram-id");
  assert.equal(parseInstagramSignedRequest(signed, "wrong-secret"), null);
  assert.equal(parseInstagramSignedRequest(`${signature}=.${payload}`, secret), null);
  assert.equal(parseInstagramSignedRequest(`${signature}.${payload}x`, secret), null);
});

test("ranking handles zero followers, missing data and finite outputs", () => {
  const zero = scoreCreator({ engagementRate: 0, growthRate: null, reachRate: null, followers: 0, postsInWindow: null });
  assert.equal(zero.score, 0);
  assert.equal(Number.isFinite(zero.score), true);
  assert.deepEqual(scoreNormalizedCreator({ engagement: null, growth: null, reach: null, audience: null, consistency: null }), { score: null, completeness: 0 });
  assert.equal(scoreNormalizedCreator({ engagement: 50, growth: -40, reach: null, audience: 20, consistency: null }).score >= 0, true);
});

test("ranking cohorts remain pending until at least two comparable creators exist", () => {
  assert.equal(hasComparableRankingCohort(0), false);
  assert.equal(hasComparableRankingCohort(1), false);
  assert.equal(hasComparableRankingCohort(2), true);
  assert.equal(hasComparableRankingCohort(2.5), false);
});

test("single-creator ranking data has no fabricated comparative percentile", () => {
  assert.equal(comparablePercentile([{ id: "creator-1", value: 42 }], "creator-1"), null);
  assert.equal(comparablePercentile([{ id: "creator-1", value: 42 }], "missing"), null);
});

test("ranking percentiles use shared average ranks for ties and deterministic values", () => {
  const values = [{ id: "a", value: 10 }, { id: "b", value: 10 }, { id: "c", value: 20 }];
  assert.equal(comparablePercentile(values, "a"), 25);
  assert.equal(comparablePercentile(values, "b"), 25);
  assert.equal(comparablePercentile(values, "c"), 100);
});

function withMetaEnv(run) {
  const names = ["INSTAGRAM_AUTH_PROVIDER", "META_APP_ID", "META_APP_SECRET", "META_CONFIG_ID", "META_API_VERSION", "INSTAGRAM_REDIRECT_URI", "INSTAGRAM_TOKEN_ENCRYPTION_KEY", "APP_URL"];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  Object.assign(process.env, {
    INSTAGRAM_AUTH_PROVIDER: "meta_unified",
    META_APP_ID: "1234567890",
    META_APP_SECRET: "controlled-test-secret",
    META_CONFIG_ID: "9876543210",
    META_API_VERSION: "v27.0",
    INSTAGRAM_REDIRECT_URI: "https://app.example.test/api/auth/instagram/callback",
    INSTAGRAM_TOKEN_ENCRYPTION_KEY: Buffer.alloc(32, 4).toString("base64"),
    APP_URL: "https://app.example.test",
  });
  return Promise.resolve().then(run).finally(() => {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  });
}

test("Meta Unified Login uses Facebook Login for Business config and exact callback", async () => withMetaEnv(() => {
  const url = new URL(authorizationUrl("state-controlled-test"));
  assert.equal(url.origin + url.pathname, "https://www.facebook.com/v27.0/dialog/oauth");
  assert.equal(url.searchParams.get("client_id"), "1234567890");
  assert.equal(url.searchParams.get("config_id"), "9876543210");
  assert.equal(url.searchParams.get("redirect_uri"), "https://app.example.test/api/auth/instagram/callback");
  assert.equal(url.searchParams.get("response_type"), "code");
  assert.equal(url.searchParams.get("state"), "state-controlled-test");
  assert.equal(url.searchParams.get("prompt"), "login");
  assert.equal(url.searchParams.has("scope"), false);
  assert.equal(url.searchParams.get("override_default_response_type"), "true");
  assert.equal(url.searchParams.get("display"), "popup");
}));

test("Meta OAuth configuration uses the exact trusted Vercel Preview callback", async () => withMetaEnv(() => {
  const names = ["VERCEL", "VERCEL_ENV", "VERCEL_BRANCH_URL", "VERCEL_URL", "YINSTATOP_LOCAL_ONLY"];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  try {
    Object.assign(process.env, { VERCEL: "1", VERCEL_ENV: "preview", VERCEL_BRANCH_URL: "branch-preview.vercel.app", VERCEL_URL: "deployment-preview.vercel.app" });
    process.env.INSTAGRAM_REDIRECT_URI = "https://branch-preview.vercel.app/api/auth/instagram/callback";
    process.env.APP_URL = "https://branch-preview.vercel.app";
    assert.equal(instagramConfig().configured, true);
    process.env.VERCEL_URL = "new-deployment-preview.vercel.app";
    assert.equal(instagramConfig().configured, true);
    process.env.APP_URL = "https://new-deployment-preview.vercel.app";
    assert.equal(instagramConfig().configured, false);
    process.env.APP_URL = "https://branch-preview.vercel.app";
    process.env.INSTAGRAM_REDIRECT_URI += "?unexpected=true";
    assert.equal(instagramConfig().configured, false);
    process.env.INSTAGRAM_REDIRECT_URI = "https://evil.example/api/auth/instagram/callback";
    assert.equal(instagramConfig().configured, false);
    process.env.YINSTATOP_LOCAL_ONLY = "1";
    process.env.INSTAGRAM_REDIRECT_URI = "https://branch-preview.vercel.app/api/auth/instagram/callback";
    assert.equal(instagramConfig().configured, false);
  } finally { for (const name of names) { if (previous[name] === undefined) delete process.env[name]; else process.env[name] = previous[name]; } }
}));

test("explicit Preview hostname keeps the same OAuth callback across deployments and rejects a stale alias", async () => withMetaEnv(() => {
  const names = ["VERCEL", "VERCEL_ENV", "VERCEL_BRANCH_URL", "VERCEL_URL", "VERCEL_PROJECT_PRODUCTION_URL", "YINSTATOP_PREVIEW_HOSTNAME", "YINSTATOP_LOCAL_ONLY"];
  const previous = Object.fromEntries(names.map(name => [name, process.env[name]]));
  try {
    Object.assign(process.env, { VERCEL: "1", VERCEL_ENV: "preview", VERCEL_BRANCH_URL: "broken-git-branch.vercel.app", VERCEL_URL: "first-build.vercel.app", VERCEL_PROJECT_PRODUCTION_URL: "prod.vercel.app", YINSTATOP_PREVIEW_HOSTNAME: "review.example.test", APP_URL: "https://review.example.test", INSTAGRAM_REDIRECT_URI: "https://review.example.test/api/auth/instagram/callback" });
    assert.equal(instagramConfig().configured, true);
    assert.equal(instagramConfig().stablePreviewOrigin, "https://review.example.test");
    assert.equal(new URL(authorizationUrl("fixture-state")).searchParams.get("redirect_uri"), process.env.INSTAGRAM_REDIRECT_URI);
    process.env.VERCEL_URL = "second-build.vercel.app";
    assert.equal(instagramConfig().configured, true);
    assert.equal(matchesCanonicalPreviewRequest("https://review.example.test/api/auth/instagram/callback"), true);
    assert.equal(matchesCanonicalPreviewRequest("https://broken-git-branch.vercel.app/api/auth/instagram/callback"), false);
    assert.equal(matchesCanonicalPreviewRequest("https://second-build.vercel.app/api/auth/instagram/callback"), false);
    process.env.INSTAGRAM_REDIRECT_URI = "https://broken-git-branch.vercel.app/api/auth/instagram/callback";
    assert.equal(instagramConfig().configured, false);
    process.env.INSTAGRAM_REDIRECT_URI = "https://review.example.test/api/auth/instagram/callback";
    process.env.YINSTATOP_PREVIEW_HOSTNAME = "prod.vercel.app";
    assert.equal(instagramConfig().configured, false);
    process.env.YINSTATOP_PREVIEW_HOSTNAME = "https://review.example.test";
    assert.equal(instagramConfig().configured, false);
  } finally { for (const name of names) { if (previous[name] === undefined) delete process.env[name]; else process.env[name] = previous[name]; } }
}));

test("Instagram Login uses Instagram's authorization endpoint without Meta Business config", () => {
  const names = ["INSTAGRAM_AUTH_PROVIDER", "INSTAGRAM_APP_ID", "INSTAGRAM_APP_SECRET", "INSTAGRAM_API_VERSION", "INSTAGRAM_REDIRECT_URI", "INSTAGRAM_TOKEN_ENCRYPTION_KEY", "APP_URL"];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  Object.assign(process.env, {
    INSTAGRAM_AUTH_PROVIDER: "instagram_login",
    INSTAGRAM_APP_ID: "1357913579",
    INSTAGRAM_APP_SECRET: "controlled-instagram-secret",
    INSTAGRAM_API_VERSION: "v27.0",
    INSTAGRAM_REDIRECT_URI: "https://app.example.test/api/auth/instagram/callback",
    INSTAGRAM_TOKEN_ENCRYPTION_KEY: Buffer.alloc(32, 5).toString("base64"),
    APP_URL: "https://app.example.test",
  });
  try {
    const url = new URL(authorizationUrl("instagram-login-state", "instagram_login"));
    assert.equal(url.origin + url.pathname, "https://www.instagram.com/oauth/authorize");
    assert.equal(url.searchParams.get("client_id"), "1357913579");
    assert.equal(url.searchParams.get("redirect_uri"), "https://app.example.test/api/auth/instagram/callback");
    assert.equal(url.searchParams.get("response_type"), "code");
    assert.equal(url.searchParams.get("scope"), "instagram_business_basic,instagram_business_manage_insights");
    assert.equal(url.searchParams.has("config_id"), false);
    assert.equal(url.searchParams.get("state"), "instagram-login-state");
  } finally {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
});

test("Instagram request timeout configuration is bounded and defaults safely", () => {
  assert.equal(instagramRequestTimeoutMs("20000"), 20_000);
  assert.equal(instagramRequestTimeoutMs("999"), 12_000);
  assert.equal(instagramRequestTimeoutMs("999999"), 12_000);
  assert.equal(instagramRequestTimeoutMs("not-a-number"), 12_000);
});

test("Instagram paging URLs cannot switch Graph origins or credentials", async () => withMetaEnv(async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (url, options) => {
    calls++;
    assert.equal(url.searchParams.get("access_token"), "owned-token");
    assert.equal(options.redirect, "error");
    return Response.json({ data: [] });
  };
  try {
    await instagramGet("https://graph.facebook.com/v27.0/123/media?access_token=other-token&after=page", "owned-token", {}, "meta_unified");
    for (const url of ["https://graph.facebook.com:444/v27.0/media", "https://evil.example/v27.0/media", "https://user:pass@graph.facebook.com/v27.0/media", "https://graph.facebook.com/v26.0/media"]) {
      await assert.rejects(instagramGet(url, "owned-token", {}, "meta_unified"), { category: "UPSTREAM" });
    }
    assert.equal(calls, 1);
  } finally { globalThis.fetch = originalFetch; }
}));

test("Instagram avoids retrying unsupported requests and prolonged rate limits", async () => withMetaEnv(async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  try {
    globalThis.fetch = async () => { calls++; return Response.json({ error: { code: 100 } }, { status: 400 }); };
    await assert.rejects(instagramGet("me/insights", "test-token"), { category: "UPSTREAM" });
    assert.equal(calls, 1);
    calls = 0;
    globalThis.fetch = async () => { calls++; return Response.json({ error: { code: 4 } }, { status: 429, headers: { "Retry-After": "120" } }); };
    await assert.rejects(instagramGet("me/insights", "test-token"), { category: "RATE_LIMITED", retryAfterSeconds: 120 });
    assert.equal(calls, 1);
  } finally { globalThis.fetch = originalFetch; }
}));

test("Instagram distinguishes transport failures from real request deadline aborts", async () => withMetaEnv(async () => {
  const originalFetch = globalThis.fetch;
  const originalInfo = console.info;
  let calls = 0;
  const diagnostics = [];
  globalThis.fetch = async () => { calls += 1; throw new TypeError("fetch failed with sensitive details"); };
  console.info = (...args) => diagnostics.push(args.join(" "));
  try {
    await assert.rejects(instagramGet("me", "do-not-log-token", {}, "meta_unified", "profile"), (error) => {
      assert.equal(error.category, "UPSTREAM");
      return true;
    });
    assert.equal(calls, 3);
    const rendered = diagnostics.join(" ");
    assert.match(rendered, /profile/);
    assert.match(rendered, /UPSTREAM/);
    assert.doesNotMatch(rendered, /do-not-log-token|sensitive details|access_token/);

    calls = 0;
    globalThis.fetch = async () => { calls += 1; throw new DOMException("deadline expired", "TimeoutError"); };
    await assert.rejects(instagramGet("me", "do-not-log-token", {}, "meta_unified", "profile"), (error) => {
      assert.equal(error.category, "TIMEOUT");
      return true;
    });
    assert.equal(calls, 3);
  } finally {
    globalThis.fetch = originalFetch;
    console.info = originalInfo;
  }
}));

test("Unified Login account insights request the total_value metric type required by Meta v27", async () => withMetaEnv(async () => {
  const previousFetch = globalThis.fetch;
  let requested;
  globalThis.fetch = async (input) => {
    requested = new URL(input);
    return Response.json({ data: [{ name: "reach" }] });
  };
  try {
    const result = await getAccountInsights("controlled-token", "instagram-account-1", "meta_unified");
    assert.deepEqual(result.data.map((item) => item.name), ["reach"]);
    assert.equal(requested.hostname, "graph.facebook.com");
    assert.equal(requested.searchParams.get("metric_type"), "total_value");
    assert.equal(requested.searchParams.get("period"), "day");
    assert.equal(requested.searchParams.get("metric"), "reach,views,shares,saves,total_interactions");
  } finally { globalThis.fetch = previousFetch; }
}));

test("Unified Login requests Insights from the parent media ID, including carousel albums", async () => withMetaEnv(async () => {
  const previousFetch = globalThis.fetch;
  let requested;
  globalThis.fetch = async (input) => {
    requested = new URL(input);
    return Response.json({ data: [] });
  };
  try {
    await getMediaInsights("controlled-token", "carousel-parent-1", "meta_unified");
    assert.equal(requested.hostname, "graph.facebook.com");
    assert.equal(requested.pathname.endsWith("/carousel-parent-1/insights"), true);
    assert.equal(requested.searchParams.get("metric"), "reach,views,likes,comments,saved,shares,total_interactions");
  } finally { globalThis.fetch = previousFetch; }
}));

test("total interactions never substitutes the distinct accounts_engaged metric", () => {
  assert.equal(readInsightMetric([{ name: "accounts_engaged", total_value: { value: 17 } }], "total_interactions"), null);
  assert.equal(readInsightMetric([{ name: "total_interactions", total_value: { value: 0 } }], "total_interactions"), 0);
  assert.equal(readInsightMetric([{ name: "saved", values: [{ value: 4 }] }], "saved"), 4);
});

test("Instagram status marks only expired connected credentials as requiring reconnection", () => {
  const now = Date.now();
  assert.equal(effectiveInstagramStatus("CONNECTED", new Date(now - 1), now), "REAUTH_REQUIRED");
  assert.equal(effectiveInstagramStatus("CONNECTED", new Date(now + 1), now), "CONNECTED");
  assert.equal(effectiveInstagramStatus("CONNECTED", null, now), "CONNECTED");
  assert.equal(effectiveInstagramStatus("DISCONNECTED", new Date(now - 1), now), "DISCONNECTED");
});

test("Instagram callback redirects use the configured origin, not an untrusted Host", async () => withMetaEnv(() => {
  const redirect = instagramSafeRedirect("https://attacker.example/callback", "/login?instagram=error");
  assert.equal(redirect.origin, "https://app.example.test");
  assert.equal(redirect.href.endsWith("#"), true);
  assert.throws(() => instagramSafeRedirect("https://attacker.example/callback", "https://attacker.example/"), /internal application path/);
  assert.throws(() => instagramSafeRedirect("https://attacker.example/callback", "/\\\\attacker.example/"), /internal application path/);
}));

test("hosted auth accepts the configured origin even when the server uses a proxy-local URL", () => {
  const previous = process.env.APP_URL;
  const previousNodeEnv = process.env.NODE_ENV;
  const canonical = "https://yinstatop-theta.vercel.app";
  process.env.APP_URL = canonical;
  process.env.NODE_ENV = "production";
  try {
    const request = (origin) => ({ url: "http://localhost:3000/api/auth/email-code/request", headers: new Headers({ origin, "x-forwarded-host": "foreign.example.test" }) });
    assert.equal(hasSameOrigin(request(canonical)), true);
    assert.equal(hasSameOrigin(request("https://yinstatop-beta.vercel.app")), false);
    assert.equal(hasSameOrigin(request(`${canonical}/test`)), false);
    assert.equal(hasSameOrigin(request("https://foreign.example.test")), false);
    delete process.env.APP_URL;
    assert.equal(hasSameOrigin(request("http://localhost:3000")), false);
  } finally {
    if (previous === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = previous;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  }
});

test("authentication redirects use validated APP_URL instead of a proxy-local request URL", () => {
  const previous = process.env.APP_URL;
  process.env.APP_URL = "https://freehand-detergent-hydroxide.ngrok-free.dev";
  try {
    const target = applicationRedirect("/dashboard/creator", "http://localhost:3000/api/auth/instagram/callback");
    assert.equal(target.origin, "https://freehand-detergent-hydroxide.ngrok-free.dev");
    assert.equal(target.pathname, "/dashboard/creator");
    assert.equal(applicationOrigin("http://localhost:3000").origin, target.origin);
  } finally {
    if (previous === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = previous;
  }
});

test("application redirects reject external destinations and untrusted public-origin fallback", () => {
  const previous = process.env.APP_URL;
  delete process.env.APP_URL;
  try {
    assert.throws(() => applicationRedirect("//attacker.example/path", "http://localhost:3000"));
    assert.throws(() => applicationRedirect("/\\\\attacker.example", "http://localhost:3000"));
    assert.throws(() => applicationOrigin("https://attacker.example/path"));
  } finally {
    if (previous !== undefined) process.env.APP_URL = previous;
  }
});

test("production and guarded staging reject localhost as the canonical app origin", () => {
  assert.throws(() => applicationOrigin(undefined, { APP_URL: "http://localhost:3000", NODE_ENV: "production" }));
  assert.throws(() => applicationOrigin(undefined, { APP_URL: "http://localhost:3000", YINSTATOP_STAGING_MODE: "1" }));
});

test("explicit local-only staging preserves canonical HTTPS origin while allowing loopback session cookies", () => {
  const env = { APP_URL: "https://app.example.test", NODE_ENV: "development", YINSTATOP_STAGING_MODE: "1", YINSTATOP_LOCAL_ONLY: "1" };
  assert.equal(applicationOrigin(undefined, env).origin, "https://app.example.test");
  assert.equal(shouldUseSecureCookies(env), false);
  assert.equal(shouldUseSecureCookies({ ...env, NODE_ENV: "production" }), true);
});

test("local-only staging accepts loopback aliases on the same port", () => {
  const previous = process.env.YINSTATOP_LOCAL_ONLY;
  const previousMode = process.env.YINSTATOP_STAGING_MODE;
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.YINSTATOP_LOCAL_ONLY = "1";
  process.env.YINSTATOP_STAGING_MODE = "1";
  process.env.NODE_ENV = "development";
  try {
    const request = (url, origin) => ({ url, headers: { get: (name) => name === "origin" ? origin : null } });
    assert.equal(hasSameOrigin(request("http://127.0.0.1:3000/api/write", "http://127.0.0.1:3000")), true);
    assert.equal(hasSameOrigin(request("http://localhost:3031/api/write", "http://127.0.0.1:3031")), true);
    assert.equal(hasSameOrigin(request("http://localhost:3031/api/write", "http://127.0.0.1:3000")), false);
    assert.equal(hasSameOrigin(request("http://localhost:3031/api/write", "http://127.0.0.1:3031/path")), false);
    assert.equal(hasSameOrigin(request("http://localhost:3031/api/write", "https://127.0.0.1:3031")), false);
    assert.equal(hasSameOrigin(request("http://127.0.0.1:3000/api/write", "https://attacker.example")), false);
    assert.equal(hasSameOrigin(request("http://192.168.1.4:3000/api/write", "http://192.168.1.4:3000")), false);
  } finally {
    if (previous === undefined) delete process.env.YINSTATOP_LOCAL_ONLY; else process.env.YINSTATOP_LOCAL_ONLY = previous;
    if (previousMode === undefined) delete process.env.YINSTATOP_STAGING_MODE; else process.env.YINSTATOP_STAGING_MODE = previousMode;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previousNodeEnv;
  }
});

test("Instagram public callbacks never fall back to localhost without a canonical origin", () => {
  const previous = process.env.APP_URL;
  delete process.env.APP_URL;
  try {
    assert.throws(() => instagramSafeRedirect("https://public.example/callback", "/dashboard/creator"), /APP_URL must be configured/);
    assert.equal(instagramSafeRedirect("http://localhost:3000/api/auth/instagram/callback", "/login").origin, "http://localhost:3000");
  } finally {
    if (previous === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = previous;
  }
});

test("avatar URL validation allows only HTTPS Meta and configured avatar hosts", () => {
  assert.equal(isTrustedAvatarUrl("https://scontent.fdel1-5.fna.fbcdn.net/photo.jpg?signature=kept"), true);
  assert.equal(isTrustedAvatarUrl("https://instagram.fabc1-1.fna.fbcdn.net/media.jpg"), true);
  assert.equal(isTrustedAvatarUrl("https://scontent.cdninstagram.com/image.webp?exp=123"), true);
  assert.equal(isTrustedAvatarUrl("https://ui-avatars.com/api/?name=Creator"), true);
  assert.equal(isTrustedAvatarUrl("http://scontent.fbcdn.net/photo.jpg"), false);
  assert.equal(isTrustedAvatarUrl("https://evil.example/photo.jpg"), false);
  assert.equal(isTrustedAvatarUrl("https://fbcdn.net.evil.example/photo.jpg"), false);
  assert.equal(isTrustedAvatarUrl("https://user:pass@scontent.fbcdn.net/photo.jpg"), false);
  assert.equal(isTrustedAvatarUrl("https://scontent.fbcdn.net:8443/photo.jpg"), false);
  assert.equal(isTrustedAvatarUrl(null), false);
  assert.equal(isMetaCdnAvatarUrl("https://scontent.fbcdn.net/photo.jpg?sig=one"), true);
  assert.equal(isMetaCdnAvatarUrl("https://ui-avatars.com/api/?name=Creator"), false);
});

test("Instagram linking requires an authenticated Creator session and preserves session binding", () => {
  assert.equal(canStartInstagramFlow(null), false);
  assert.equal(canStartInstagramFlow("CREATOR"), true);
  assert.equal(canStartInstagramFlow("BRAND"), false);
  assert.equal(canCompleteInstagramFlow({ role: null, userId: null, boundUserId: null }), false);
  assert.equal(canCompleteInstagramFlow({ role: "CREATOR", userId: "creator-1", boundUserId: null }), false);
  assert.equal(canCompleteInstagramFlow({ role: "CREATOR", userId: "creator-1", boundUserId: "creator-1" }), true);
  assert.equal(canCompleteInstagramFlow({ role: "CREATOR", userId: "creator-2", boundUserId: "creator-1" }), false);
  assert.equal(canCompleteInstagramFlow({ role: "BRAND", userId: "brand-1", boundUserId: "creator-1" }), false);
  assert.equal(canCompleteInstagramFlow({ role: "CREATOR", userId: "creator-1", boundUserId: null }), false);
});

test("Meta Unified Login exchanges authorization code at Graph API without exposing credentials", async () => withMetaEnv(async () => {
  let requested;
  const token = await exchangeUnifiedAuthorizationCode("controlled-code", async (input) => {
    requested = new URL(input);
    return Response.json({ access_token: "controlled-system-user-token", expires_in: 3600, token_type: "bearer" });
  });
  assert.equal(requested.origin + requested.pathname, "https://graph.facebook.com/v27.0/oauth/access_token");
  assert.equal(requested.searchParams.get("redirect_uri"), "https://app.example.test/api/auth/instagram/callback");
  assert.equal(requested.searchParams.get("client_id"), "1234567890");
  assert.equal(requested.searchParams.get("client_secret"), "controlled-test-secret");
  assert.equal(requested.searchParams.get("code"), "controlled-code");
  assert.deepEqual(token, { accessToken: "controlled-system-user-token", expiresIn: 3600, tokenType: "bearer" });
}));

test("Meta authorization exchange preserves only structured error codes for diagnostics", async () => withMetaEnv(async () => {
  await assert.rejects(
    exchangeUnifiedAuthorizationCode("controlled-code", async () => Response.json({ error: { message: "controlled secret text", type: "OAuthException", code: 100, error_subcode: 36008 } }, { status: 400 })),
    (error) => error instanceof UnifiedLoginError && error.metaCode === 100 && error.metaSubcode === 36008 && error.metaType === "OAuthException",
  );
}));

test("OAuth diagnostics contain error codes but omit messages and tokens", () => {
  const lines = [];
  const originalError = console.error;
  console.error = (line) => lines.push(String(line));
  try {
    logInstagramOAuthFailure("callback_failed", "authorization_code_exchange", Object.assign(
      new Error("secret access_token and authorization code"),
      { code: "P2021", category: "UPSTREAM", metaCode: 190, metaSubcode: 463, metaType: "OAuthException" },
    ));
  } finally { console.error = originalError; }
  assert.equal(lines.length, 1);
  assert.match(lines[0], /P2021/);
  assert.match(lines[0], /190/);
  assert.match(lines[0], /463/);
  assert.doesNotMatch(lines[0], /secret|access_token|authorization code/);
});

test("authentication diagnostics identify Prisma errors without logging credentials or request data", () => {
  const lines = [];
  const originalError = console.error;
  console.error = (line) => lines.push(String(line));
  try {
    logAuthActionFailure("login", "account_lookup", Object.assign(
      new Error("user@example.test password=do-not-log"),
      { code: "P2022" },
    ));
  } finally { console.error = originalError; }
  assert.match(lines[0], /P2022/);
  assert.doesNotMatch(lines[0], /user@example|password=|do-not-log/);
});

test("dashboard authorization keeps Creator and Brand routes role-bound", () => {
  assert.equal(dashboardForRole("CREATOR"), "/dashboard/creator");
  assert.equal(dashboardForRole("BRAND"), "/dashboard/brand");
  assert.equal(roleSafeDashboardRedirect("/dashboard/creator", "BRAND"), "/dashboard/brand");
  assert.equal(roleSafeDashboardRedirect("/dashboard/creator/settings", "BRAND"), "/dashboard/brand");
  assert.equal(roleSafeDashboardRedirect("/dashboard/brand", "CREATOR"), "/dashboard/creator");
  assert.equal(roleSafeDashboardRedirect("/dashboard/brand/campaigns", "CREATOR"), "/dashboard/creator");
  assert.equal(roleSafeDashboardRedirect("/dashboard/creator", "CREATOR"), null);
  assert.equal(roleSafeDashboardRedirect("/dashboard/brand", "BRAND"), null);
});

test("Meta Unified Login validates permissions and discovers multiple assigned accounts", async () => withMetaEnv(async () => {
  const originalFetch = globalThis.fetch;
  const requested = [];
  const responses = [
    ["/debug_token", { data: { app_id: "1234567890", user_id: "system-user-1", is_valid: true, expires_at: 1900000000, issued_at: 1800000000, scopes: ["instagram_basic", "instagram_manage_insights"] } }],
    ["/me", { id: "system-user-1", client_business_id: "business-1" }],
    ["/me/assigned_instagram_accounts", { data: [{ id: "ig-1", username: "creator-one" }, { id: "ig-2", username: "creator-two" }] }],
    ["/ig-1", { id: "ig-1", username: "creator-one", followers_count: 12 }],
    ["/ig-2", { id: "ig-2", username: "creator-two", followers_count: 34 }],
  ];
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    requested.push(url);
    const match = responses.find(([suffix]) => url.pathname.endsWith(suffix));
    assert.ok(match, `Unexpected Graph API request: ${url.pathname}`);
    return Response.json(match[1]);
  };
  try {
    const result = await getUnifiedConnection("controlled-system-user-token");
    assert.equal(result.tokenType, "BUSINESS_INTEGRATION_SYSTEM_USER");
    assert.equal(result.clientBusinessId, "business-1");
    assert.equal(result.metaSystemUserId, "system-user-1");
    assert.deepEqual(result.accounts.map(({ id, username }) => [id, username]), [["ig-1", "creator-one"], ["ig-2", "creator-two"]]);
    assert.ok(requested.every((url) => url.hostname === "graph.facebook.com"));
    const assignedAccountsRequest = requested.find((url) => url.pathname.endsWith("/me/assigned_instagram_accounts"));
    assert.equal(assignedAccountsRequest.searchParams.get("fields"), "id,username");
    const profileRequest = requested.find((url) => url.pathname.endsWith("/ig-1"));
    assert.equal(profileRequest.searchParams.get("fields").includes("account_type"), false);
  } finally { globalThis.fetch = originalFetch; }
}));

test("Meta Unified Login refuses a valid token missing required insights permission", async () => withMetaEnv(async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    return Response.json(url.pathname.endsWith("/debug_token")
      ? { data: { app_id: "1234567890", user_id: "system-user-1", is_valid: true, scopes: ["instagram_basic"] } }
      : { id: "system-user-1", client_business_id: "business-1" });
  };
  try {
    await assert.rejects(getUnifiedConnection("controlled-token"), (error) => error instanceof UnifiedLoginError && error.category === "MISSING_PERMISSION");
  } finally { globalThis.fetch = originalFetch; }
}));

test("Unified Login business-integration system-user tokens never use the Instagram user-token refresh flow", () => {
  const now = Date.now();
  assert.equal(tokenRenewalAction({
    provider: "meta_unified", tokenType: "BUSINESS_INTEGRATION_SYSTEM_USER",
    expiresAt: new Date(now + 6 * 86400_000), issuedAt: new Date(now - 2 * 86400_000), now,
  }), "none");
  assert.equal(tokenRenewalAction({
    provider: "meta_unified", tokenType: "BUSINESS_INTEGRATION_SYSTEM_USER",
    expiresAt: null, issuedAt: new Date(now - 30 * 86400_000), now,
  }), "none");
  assert.equal(tokenRenewalAction({
    provider: "meta_unified", tokenType: "BUSINESS_INTEGRATION_SYSTEM_USER",
    expiresAt: new Date(now - 1), issuedAt: new Date(now - 60 * 86400_000), now,
  }), "reconnect");
});

test("expiring Instagram Login user tokens refresh only after Meta's 24-hour minimum age", () => {
  const now = Date.now();
  const expiringSoon = new Date(now + 6 * 86400_000);
  assert.equal(tokenRenewalAction({ provider: "instagram_login", tokenType: "INSTAGRAM_USER", expiresAt: expiringSoon, issuedAt: new Date(now - 2 * 86400_000), now }), "refresh_instagram_user");
  assert.equal(tokenRenewalAction({ provider: "instagram_login", tokenType: "INSTAGRAM_USER", expiresAt: expiringSoon, issuedAt: new Date(now - 60 * 60_000), now }), "none");
  assert.equal(tokenRenewalAction({ provider: "instagram_login", tokenType: "INSTAGRAM_USER", expiresAt: new Date(now - 1), issuedAt: new Date(now - 2 * 86400_000), now }), "reconnect");
});

test("Meta token revocation is rejected before asset discovery", async () => withMetaEnv(async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    return Response.json(url.pathname.endsWith("/debug_token")
      ? { data: { app_id: "1234567890", user_id: "system-user-1", is_valid: false, scopes: [] } }
      : { id: "system-user-1", client_business_id: "business-1" });
  };
  try {
    await assert.rejects(getUnifiedConnection("revoked-controlled-token"), (error) => error instanceof UnifiedLoginError && error.category === "TOKEN_INVALID");
  } finally { globalThis.fetch = originalFetch; }
}));

test("staging access gate accepts only the configured Basic Auth credentials", () => {
  const username = "staging-reviewer";
  const password = "local-only-test-password";
  const header = `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`;
  assert.equal(isStagingAccessAuthorized(header, username, password), true);
  assert.equal(isStagingAccessAuthorized(header, username, "wrong-password"), false);
  assert.equal(isStagingAccessAuthorized(null, username, password), false);
  assert.equal(isStagingAccessAuthorized(header, undefined, password), false);
});

test("staging allows only required callback and policy paths past Basic Auth", () => {
  assert.equal(isPublicStagingPath("/api/auth/instagram/callback"), true);
  assert.equal(isPublicStagingPath("/api/instagram/webhook"), true);
  assert.equal(isPublicStagingPath("/api/instagram/webhook/extra"), false);
  assert.equal(isPublicStagingPath("/api/auth/instagram"), false);
  assert.equal(isPublicStagingPath("/login"), false);
  assert.equal(isPublicStagingPath("/dashboard/creator/settings"), false);
});

test("Meta webhook verification token is exact and rejects missing or incorrect tokens", () => {
  assert.equal(validWebhookVerificationToken("local-verification-token", "local-verification-token"), true);
  assert.equal(validWebhookVerificationToken("wrong-token", "local-verification-token"), false);
  assert.equal(validWebhookVerificationToken(null, "local-verification-token"), false);
  assert.equal(validWebhookVerificationToken("local-verification-token", undefined), false);
});

test("staging server logs redact sensitive OAuth and webhook query parameters", () => {
  const line = "GET /api/auth/instagram/callback?code=secret-code&state=secret-state 307; /api/instagram/webhook?hub.verify_token=secret-token&hub.challenge=123";
  const redacted = redactSensitiveUrlParams(line);
  for (const secret of ["secret-code", "secret-state", "secret-token"]) assert.equal(redacted.includes(secret), false);
  assert.match(redacted, /code=\[REDACTED\]/);
  assert.match(redacted, /state=\[REDACTED\]/);
  assert.match(redacted, /hub\.verify_token=\[REDACTED\]/);
  assert.match(redacted, /hub\.challenge=123/);
});

test("Meta webhook verification accepts only a well-formed hex token and returns the exact challenge", () => {
  const token = "ab".repeat(32);
  const query = (values) => new URLSearchParams(values);
  const valid = verifyMetaWebhookChallenge(query([["hub.mode", "subscribe"], ["hub.verify_token", token], ["hub.challenge", "123456789"]]), token);
  assert.deepEqual(valid, { status: 200, challenge: "123456789" });
  assert.equal(isWebhookVerificationTokenFormat(token), true);
  assert.equal(isWebhookVerificationTokenFormat(`${token}\n`), false);
  assert.equal(isWebhookVerificationTokenFormat(`"${token}"`), false);
  assert.equal(verifyMetaWebhookChallenge(query([["hub.mode", "subscribe"], ["hub.verify_token", "cd".repeat(32)], ["hub.challenge", "123"]]), token).status, 403);
  assert.equal(verifyMetaWebhookChallenge(query([["hub.mode", "subscribe"], ["hub.challenge", "123"]]), token).status, 403);
  assert.equal(verifyMetaWebhookChallenge(query([["hub.verify_token", token], ["hub.challenge", "123"]]), token).status, 403);
  assert.equal(verifyMetaWebhookChallenge(query([["hub.mode", "unsubscribe"], ["hub.verify_token", token], ["hub.challenge", "123"]]), token).status, 403);
  assert.equal(verifyMetaWebhookChallenge(query([["hub.mode", "subscribe"], ["hub.verify_token", token]]), token).status, 403);
  assert.equal(verifyMetaWebhookChallenge(query([]), undefined).status, 503);
});

test("Meta webhook verifies SHA-256 over raw request bytes and rejects tampering", () => {
  const secret = "local-webhook-test-secret";
  const rawBody = Buffer.from('{"object":"instagram","entry":[]}');
  const signature = `sha256=${createHmac("sha256", secret).update(rawBody).digest("hex")}`;
  assert.equal(validMetaWebhookSignature(rawBody, signature, secret), true);
  assert.equal(validMetaWebhookSignature(Buffer.from('{"object":"instagram","entry":[{}]}'), signature, secret), false);
  assert.equal(validMetaWebhookSignature(rawBody, "sha256=bad", secret), false);
  assert.equal(validMetaWebhookSignature(rawBody, signature, undefined), false);
});

test("Meta webhook accepts only JSON object events with an entry array", () => {
  assert.equal(isMetaWebhookEvent({ object: "instagram", entry: [] }), true);
  assert.equal(isMetaWebhookEvent({ object: "", entry: [] }), false);
  assert.equal(isMetaWebhookEvent({ object: "instagram", entry: {} }), false);
  assert.equal(isMetaWebhookEvent(null), false);
});

test("staging verification mail cannot target anyone outside its one-address allowlist", async () => {
  const names = ["YINSTATOP_STAGING_MODE", "STAGING_EMAIL_ALLOWLIST", "EMAIL_PROVIDER", "RESEND_API_KEY", "AUTH_FROM_EMAIL", "APP_URL"];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  const previousFetch = globalThis.fetch;
  let calls = 0;
  let sentTo;
  process.env.YINSTATOP_STAGING_MODE = "1";
  process.env.STAGING_EMAIL_ALLOWLIST = "creator-test@example.com";
  process.env.EMAIL_PROVIDER = "resend";
  process.env.RESEND_API_KEY = "controlled-resend-test-key";
  process.env.AUTH_FROM_EMAIL = "onboarding@resend.dev";
  process.env.APP_URL = "https://staging.example.test";
  globalThis.fetch = async (_input, init) => {
    calls += 1;
    sentTo = JSON.parse(init.body).to;
    return new Response(null, { status: 200 });
  };
  try {
    await assert.rejects(
      sendEmailVerification("copied-user@example.test", "controlled-token"),
      /restricted to the authorized test recipient/,
    );
    assert.equal(calls, 0);
    await sendEmailVerification("CREATOR-TEST@example.com", "controlled-token");
    assert.equal(calls, 1);
    assert.deepEqual(sentTo, ["CREATOR-TEST@example.com"]);
  } finally {
    globalThis.fetch = previousFetch;
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
});
