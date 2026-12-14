import test from "node:test";
import assert from "node:assert/strict";
import { getSafeCallbackUrl } from "../../src/lib/auth/validation.ts";
import { homepageLink, PUBLIC_HOME_PREVIEW_LIMIT, publicCampaignBudget } from "../../src/lib/public-homepage-rules.ts";

test("public campaigns display only listed INR budgets", () => {
  assert.equal(PUBLIC_HOME_PREVIEW_LIMIT, 4);
  assert.equal(publicCampaignBudget(5000, 120000), "₹5,000–₹1,20,000");
  assert.equal(publicCampaignBudget(5000, 5000), "₹5,000");
  assert.equal(publicCampaignBudget(null, null), "Budget not listed");
  assert.equal(publicCampaignBudget(null, 5000), "Up to ₹5,000");
  assert.equal(publicCampaignBudget(5000, null), "From ₹5,000");
  assert.equal(publicCampaignBudget(7000, 5000), "Budget unavailable");
});

test("public homepage actions preserve a validated return destination for each role", () => {
  const profile = "/creator-preview/public-creator";
  const apply = "/dashboard/creator/campaigns/campaign-id/apply";
  assert.equal(new URL(homepageLink(profile, null), "https://yinstatop.invalid").searchParams.get("callbackUrl"), profile);
  assert.equal(homepageLink(profile, "BRAND"), profile);
  assert.equal(homepageLink(profile, "CREATOR"), profile);
  assert.equal(homepageLink(apply, "CREATOR"), apply);
  assert.equal(getSafeCallbackUrl(apply, "BRAND"), "/dashboard/brand/campaigns");
  assert.equal(getSafeCallbackUrl("/dashboard/creator/rankings", "BRAND"), "/dashboard/brand/rankings");
  assert.equal(getSafeCallbackUrl("/dashboard/creator/discover-campaigns", "BRAND"), "/dashboard/brand/campaigns");
});

test("callback redirects accept internal destinations and reject external or role-incompatible paths", () => {
  assert.equal(getSafeCallbackUrl("/dashboard/creator/campaigns/abc", "CREATOR"), "/dashboard/creator/campaigns/abc");
  assert.equal(getSafeCallbackUrl("https://evil.example/path", "CREATOR"), "/dashboard/creator");
  assert.equal(getSafeCallbackUrl("//evil.example/path", "BRAND"), "/dashboard/brand");
  assert.equal(getSafeCallbackUrl("/\\evil.example", "CREATOR"), "/dashboard/creator");
  assert.equal(getSafeCallbackUrl("/dashboard/brand/campaigns", "CREATOR"), "/dashboard/creator");
});
