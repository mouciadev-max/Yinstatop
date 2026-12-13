import test from "node:test";
import assert from "node:assert/strict";
import { getSafeCallbackUrl } from "../../src/lib/auth/validation.ts";
import { isPublicCampaignEligible, PUBLIC_HOME_PREVIEW_LIMIT, rankPublicPreview } from "../../src/lib/public-homepage-rules.ts";

test("public campaign rules omit draft, closed, expired, and ended campaigns", () => {
  const now = new Date("2026-12-11T00:00:00.000Z");
  const open = { status: "PUBLISHED", applicationDeadline: new Date("2026-12-12T00:00:00.000Z"), endDate: null };
  assert.equal(isPublicCampaignEligible(open, now), true);
  assert.equal(isPublicCampaignEligible({ ...open, status: "ACTIVE" }, now), true);
  assert.equal(isPublicCampaignEligible({ ...open, status: "DRAFT" }, now), false);
  assert.equal(isPublicCampaignEligible({ ...open, status: "COMPLETED" }, now), false);
  assert.equal(isPublicCampaignEligible({ ...open, applicationDeadline: new Date("2026-12-10T00:00:00.000Z") }, now), false);
  assert.equal(isPublicCampaignEligible({ ...open, endDate: now }, now), false);
});

test("public creator previews cap at four and avoid invented comparative positions", () => {
  const creators = Array.from({ length: 6 }, (_, index) => ({ followers: 100 - index, score: null, name: `creator-${index}` }));
  const results = rankPublicPreview(creators, false);
  assert.equal(PUBLIC_HOME_PREVIEW_LIMIT, 4);
  assert.equal(results.length, 4);
  assert.equal(results[0].position, null);
  assert.equal(results[0].rankingLabel, "Discovery order · verified followers");
  assert.equal(rankPublicPreview([creators[0]], false)[0].rankingLabel, "Provisional #1");
});

test("callback redirects accept internal destinations and reject external or role-incompatible paths", () => {
  assert.equal(getSafeCallbackUrl("/dashboard/creator/campaigns/abc", "CREATOR"), "/dashboard/creator/campaigns/abc");
  assert.equal(getSafeCallbackUrl("https://evil.example/path", "CREATOR"), "/dashboard/creator");
  assert.equal(getSafeCallbackUrl("//evil.example/path", "BRAND"), "/dashboard/brand");
  assert.equal(getSafeCallbackUrl("/\\evil.example", "CREATOR"), "/dashboard/creator");
  assert.equal(getSafeCallbackUrl("/dashboard/brand/campaigns", "CREATOR"), "/dashboard/creator");
});
