# Instagram API integration audit

18 December 2026

## Environment and scope

The reviewed branch is `feat/professional-ui-redesign`, starting at `76e273f5e24406fbc4919d93e540cc477dd6bc1e`. The hosted beta connection was verified with Neon session settings for the isolated beta project and branch. The database is `neondb`. Read-only checks found no connected Instagram accounts, synchronized snapshots, pending selections or synchronization logs. An authenticated Meta Graph API v27.0 app-identity request returned HTTP 200 and the expected Meta app ID. This validates the app credentials. The saved permissions, configuration compatibility, Live mode and access levels still require confirmation in the Meta dashboard.

The beta Creator's normal email/password or Brevo email-code authentication remains the entry point. Instagram connection is optional and occurs after sign-in. The existing staging Instagram connection and production were outside the scope of database operations. Scheduled synchronization remains disabled.

## Current integration contract

| Area | Current behavior |
| --- | --- |
| Authorization | Facebook Login for Business dialog with the Meta app ID, Unified Login configuration ID, exact registered HTTPS callback, response type `code`, dynamic state, `display=popup`, and `prompt=login`. Permissions are defined by the configuration. |
| Callback | Single-use, expiring database state matched to the Secure HTTP-only state cookie and authenticated Creator. Authorization code exchanged on the server. |
| Account discovery | Debug the received token, require the expected app and both permissions, read `/me` business/system-user identity, enumerate `/me/assigned_instagram_accounts`, and retrieve the selected professional account. |
| Token storage | Encrypted per connection, with provider, token type, business ID, configuration, expiry and granted permissions. An existing valid system-user token remains usable until expiry or revocation. |
| Profile and media | Graph API v27.0, `/{account-id}` and `/{account-id}/media`. Sync considers up to 30 recent media objects. Profile counts, captions, permalinks and public engagement fields are imported where present. |
| Insights | `/{account-id}/insights` requests reach, views, shares, saves and total interactions with `period=day` and `metric_type=total_value`. `/{media-id}/insights` requests lifetime media metrics, including carousel parents. Unavailable values remain nullable. The exact account reporting window and per-media metric availability must be confirmed from real beta responses. |
| Sync | Initial synchronization after selection, authenticated manual refresh with cooldown, fenced account-level lock and partial/failure states. No configured scheduled job. |
| Disconnect and deletion | Erase the connection/token, Instagram-derived snapshots, media and rankings. Public ranking consent is connection-specific and removed through its foreign key. Signed Meta callbacks and deletion receipts are validated. Disconnect removes the Yinstatop-held data and authorization material. Meta-side authorization can be removed in the client's Business Portfolio integrations. |
| Webhooks | Public challenge and signature-validated POST receiver. No subscribed-event processing or Instagram messaging feature. Current polling-based analytics needs no event subscriptions; Meta's setup requires a verification-capable webhook endpoint. |
| Rankings and privacy | Self-reported details are excluded from verified rankings. A single eligible account may have a provisional position without a comparative score. Public publication requires consent and Brand analytics visibility remains governed by sharing preferences. |

## Audit findings and changes

- Use the canonical trusted Vercel Preview origin for OAuth configuration and start the flow on the registered callback host before writing host-only state cookies. Reject extraneous callback query strings, fragments and embedded credentials. Reject a changed configuration between start and callback.
- Account-list requests require the original authenticated Creator. Selection binds the session, pending flow, approved configuration and selected asset. A short transaction consumes the entire pending flow and creates or updates the connection. Concurrent selections cannot both consume the same flow. Existing uniqueness constraints remain in force.
- Restrict Graph pagination requests to the correct HTTPS/versioned Meta origin, replace any supplied paging token with the current authorized token, reject redirects, cap pagination and deduplicate media. Omit unused media URL fields. Respect longer Retry-After values, avoid retrying permanent HTTP errors and stop remaining Insights requests after a rate limit.
- Prevent an in-flight synchronization from recreating data after disconnect or deauthorization. Acquire and recheck the SocialAccount lease in the persistence transaction. Revocation and deletion take the same row lock. Rankings also recheck and lock the connected cohort before saving. A synchronization preserves known metrics when newer fields are missing, keeps self-reported snapshots separate and reports partial results.
- Bound the scheduled job's work, compare credentials with equal-length byte buffers, validate media paging cursors against the requesting Creator, and reject noncanonical signed request signatures. Keep callback and webhook credential-bearing URLs out of application request logging. Avoid closing the authorization popup while the callback is still running.
- Filter expired connections from the ranking list and enforce metric-sharing restrictions on the legacy authenticated Creator ranking endpoint, which previously returned other Creators' private metrics.
- Keep the current Unified Login configuration, schema, Brevo service, and optional Creator onboarding. The dormant Instagram Login adapter has not been activated or live-certified.

## Independent Creator connections

Meta currently recommends Unified Login for new integrations. Creators can sign in at Meta with Instagram or Facebook and must have a professional account (Business or Creator) and access to its owning business portfolio. Unified Login does not require a linked Facebook Page. Direct Instagram Login uses a different app credential set, token family, host and permissions. The older Facebook Login Instagram setup relies on a linked Page. The existing Meta dashboard was reported to offer Unified Login and Facebook Login only, so direct Instagram Login eligibility for this app is unconfirmed. Preserve Unified Login. See [Meta's platform overview](https://developers.facebook.com/documentation/instagram-platform/overview) and [Unified Login onboarding](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/business-onboarding).

The two permissions used by Yinstatop are `instagram_basic` for profile/media and `instagram_manage_insights` for performance data. Meta requires Advanced Access for non-role clients and Live mode. Complete Business Verification for Advanced Access and the separate Tech Provider access verification for an app owned by a business serving external business clients. Meta lists both permissions among those requiring Tech Provider verification in that situation. See [Unified permissions](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/permissions), [Insights access requirements](https://developers.facebook.com/docs/insights/overview), and [Tech Providers](https://developers.facebook.com/docs/development/release/tech-providers/).

Meta documents business system-user token management through an API that requires `business_management`. The current analytics-only integration does not request it. Reconnect on actual expiry, revocation or loss of access. See [Unified token lifecycle](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/authentication).

### Meta dashboard checklist

1. Open Meta App Dashboard, Use cases, Manage messaging & content on Instagram, Customize, API setup with Unified login.
2. In Configure your app, select the existing configuration, confirm its Instagram Login Compatible label, use an Instagram asset and verify the configured `instagram_basic` and `instagram_manage_insights` permissions. Inspect the token type and expiration. The default configuration may request unrelated permissions; use the existing compatible configuration with only the access needed for analytics. If Meta requires unrelated permissions for the selected configuration, clarify with Meta before requesting them.
3. Confirm the exact registered HTTPS Preview redirect URL and matching Preview environment variables. Use the branch Preview origin for the entire sign-in and OAuth flow. Preserve the webhook callback URL and verification token configuration. For public release use the final HTTPS deployment origin and register its exact callback before enabling access.
4. For a Development mode test, invite the dedicated real professional account as an Instagram Tester and accept the invitation on Instagram. Use a Creator-owned portfolio, grant the two permissions, select the asset and confirm that Yinstatop persists the connection and synchronizes real Insights.
5. In App Review, request Advanced Access for both analytics permissions. Provide verified reviewer access to the application, actual permission-specific screen recordings and instructions, privacy policy, data deletion procedure and a reproducible successful connection. Meta's setup guide also requires a webhook verification server. A deployment-protected Preview may require approved reviewer access and Meta-server access to compliance endpoints before review.
6. Complete the business's Business Verification and Access Verification for Tech Provider status as applicable. After approval, switch to Live mode and test with an actual professional account owner who has no developer/tester role.

See [Meta setup checklist](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started), [eligibility and troubleshooting](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/eligibility-and-troubleshooting), and [Insights reference](https://developers.facebook.com/documentation/instagram-platform/insights). Do not request Instagram messaging permission for Yinstatop's internal marketplace messages.

## Live beta verification boundary

The exact branch Preview callback was registered and its Vercel environment updated, as confirmed by the app administrator. A visible Chrome window opened the protected Preview. Initial navigation reached the Vercel/Google authorization gate. Until that gate and the Creator/Meta consent flow have been completed, there is no live beta token, profile, Insights response or ranking to report. The independently verified beta database was still empty of these connection artifacts on the last read-only check. No disconnect, synchronization or live permission approval was fabricated.

For the configured branch Preview, use:

- `APP_URL=https://yinstatop-git-feat-professional-e5130a-mouciadev-maxs-projects.vercel.app`
- `INSTAGRAM_REDIRECT_URI=https://yinstatop-git-feat-professional-e5130a-mouciadev-maxs-projects.vercel.app/api/auth/instagram/callback`

The local ignored Vercel-import file was aligned with the confirmed callback. The local beta server remains a guarded loopback-only environment and intentionally disables OAuth. Meta's public webhook and compliance requests must reach their respective endpoints without providing Vercel reviewer credentials; verify that separately on the intended release host.

## Automated verification

58 Instagram tests, eight authentication tests and three public-homepage tests passed. TypeScript and targeted ESLint passed. All ten migrations applied to a newly initialized isolated loopback PostgreSQL database, and Prisma validation/generation succeeded. The isolated Next.js 16.5.1 production build succeeded. An actual local HTTP route regression used a simulated Meta transport and a disposable database to verify Creator signup, OAuth state replay rejection, account-selection session isolation, concurrent selections, encrypted token persistence, initial synchronization, zero versus missing metrics, cooldown, disconnect while synchronizing, provisional self-ranking, comparative cohort persistence, the legacy ranking privacy filter, Brand visibility exclusion and disabled scheduled sync. This is controlled integration evidence and does not establish live Meta authorization. The dependency audit reported zero vulnerabilities and the secret scanner found no matches in the reviewed index and branch history.
