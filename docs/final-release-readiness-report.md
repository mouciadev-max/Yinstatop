# Yinstatop final release readiness

**Branch** `feat/professional-ui-redesign`

**Date** December 14, 2026 (India Standard Time)

**Recommendation** Hold the production release. The current App Router build uses Next.js 14.2.35, an unsupported release covered by a published high severity advisory. A successful build and an empty npm audit response do not resolve that finding. [Next.js support policy](https://nextjs.org/support-policy) · [GHSA-8h8q-6873-q5fj](https://github.com/vercel/next.js/security/advisories/GHSA-8h8q-6873-q5fj)

## Environments and safeguards

- Connected account inspection used the guarded Neon staging branch and the loopback app on port 3031. The database probes used read-only queries. The browser allowed the app’s normal password and email-code sign-in requests and blocked Instagram OAuth and sync requests. The stored Instagram connection was preserved.
- Campaign and messaging writes use the disposable `yinstatop_e2e` cluster bound to `127.0.0.1:55432`. The test app listens on loopback port 3111. The installed client tools lacked `share/postgres.bki`; the official PostgreSQL 18.7 portable archive supplied the server files. Its published SHA-256 matched before use. The guard verified database name, server address, and the private data directory before any migration or fixture writes. [PostgreSQL Windows downloads](https://www.postgresql.org/download/windows/) · [EDB binaries and checksums](https://www.enterprisedb.com/download-postgresql-binaries)
- Production resources and hosted migration state were untouched. Test records were confined to the disposable database.

## Local email-code sign-in

There were two distinct failures. The first Chrome test window blocked its own `POST /api/auth/email-code/request`, so Chrome reported “Failed to fetch” with no HTTP response. The corrected browser filter let the request reach `http://127.0.0.1:3031/api/auth/email-code/request`, where Next.js returned HTTP 403. The CSRF guard compared browser origin `http://127.0.0.1:3031` with the server’s internally normalized `http://localhost:3031`. The request never redirected through ngrok.

The guard now accepts HTTP loopback aliases on the same port in guarded local development. Foreign origins, other ports, paths supplied in place of an origin, and HTTPS mixed with local HTTP are rejected. The public canonical app origin and production checks are unchanged. Both email endpoints use same-origin relative URLs. The email-code page now gives specific messages for a connection failure, loss of access, and a temporary server error. Request diagnostics report only the failing phase and sanitized error identifiers.

| Local request probe | Observed |
|---|---|
| Same-origin validation request with deliberately invalid email | HTTP 400 after the fix, proving validation was reached without sending mail |
| Foreign origin | HTTP 403 |
| Missing staging Basic Auth | HTTP 401 |
| Read-only Resend account probe | HTTP 200. The configured test sender and single recipient allowlist were present. |

## Connected Instagram data

The staging database matched the approved branch. The existing account was connected through Meta Unified Login and held `instagram_basic` and `instagram_manage_insights`. The most recent stored attempt was partial at **05:38:31 IST on December 14**, compared with the latest successful run completed at **15:48:08 IST on December 11**. The recent snapshot held 45 followers, 42 following, 3 media items, 54 likes, and 9 comments. Daily reach, views, shares, saves, and total interactions were null. Three media rows each held lifetime reach, views, shares, and saves. The Creator’s analytics-sharing preference remained off.

The Analytics implementation labels account insights as daily and labels media values as lifetime per synced post. The code preserves numeric zero and displays null as unavailable. The stored snapshot and media rows were verified separately from browser rendering.

## Brand Applications reliability

The earlier staging browser received HTTP 500 and logged `P2028` after Prisma reported that a transaction exceeded its five-second limit. The current QA reproduced `P2028` with one cold and two warm runs of the same two reads in the Prisma transaction. The new staging connection took about 3.91 s. PostgreSQL executed the sampled count and page queries in 0.78 ms and 0.63 ms. Their measured round trips were 313 ms and 642 ms. The sample contained one application, and `CampaignApplication.brandId` has an index. That sample can identify a transaction or remote connection issue, but it cannot establish production query performance under load.

The Brand Applications list now runs the two read queries independently. The staging probe completed both in 1.09 s. Its error and Retry UI remain available. The change preserves ownership filtering, selected fields, and pagination and leaves timeout values unchanged.

## Migration compatibility

Applying the eight original migrations to an empty PostgreSQL database succeeded, but the fixture then failed with `P2022`. A read-only schema diff showed missing `Campaign.maxFollowers`, `Campaign.minBudget`, and `Campaign.maxBudget` columns. Staging already held all three columns with the same types, defaults and nullability as Prisma. The new forward migration uses `ADD COLUMN IF NOT EXISTS`, leaving existing values in place. Prisma now also declares the Meta system-user index already defined by an existing migration, so a later schema diff does not suggest dropping it.

The ninth migration was applied to the disposable local database. Prisma then reported an empty schema diff and the fixture succeeded. Review the target schema and back up the target before any deployment migration. The local result does not authorize applying this migration to staging or production.

## Payments

Billing renders a placeholder for account balance, transactions, top-ups, invoices, payout history, and payment methods. A Prisma `Payment` model exists, but no payment processor, checkout API, or payment webhook was found. Campaign budgets and agreed prices represent recorded amounts. Payments are not release verified.

## Security and performance

- The npm audit response reported zero advisories. The maintainer advisory independently lists Next.js 14 among the affected App Router versions, and the support policy places it outside support. Move to a supported, patched release and rerun verification before launch.
- No current secret value matched across 250 scanned repository paths. Live environment files are ignored and absent from the available tracked filename history. This was a targeted local scan and does not cover leaked credentials from other systems.
- The guarded production preview returned 401 without staging Basic Auth. After the gate, guest Creator and Brand dashboard requests redirected to sign-in. Guest Insights, Applications and both messaging APIs returned 401. The E2E-only health endpoint returned 404 on the staging preview.
- Lighthouse 13.8.0 measured a loopback production build against staging with Basic Auth. These are lab results from this workstation. The homepage mobile result is the stronger signal for follow-up than the fast desktop loopback run.

| Page | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|---:|
| Home, mobile | 89 | 100 | 100 | 92 | 1.15 s | 238 ms | 0 |
| Home, desktop | 100 | 100 | 100 | 92 | 0.31 s | 0 ms | <0.001 |
| Password login, mobile | 100 | 96 | 100 | 92 | 0.77 s | 3 ms | 0.031 |

The login contrast audit found a remaining issue. Lighthouse also flagged robots.txt on the guarded local origin. Public indexing behavior requires verification on the intended release hostname. [Chrome Lighthouse documentation](https://developer.chrome.com/docs/lighthouse/overview)

## Evidence

The [mobile homepage](../artifacts/ui-redesign/release-qa/public-mobile.png), [desktop homepage](../artifacts/ui-redesign/release-qa/public-desktop.png), and [mobile password sign-in](../artifacts/ui-redesign/release-qa/public-login-mobile.png) were captured from the guarded production build. The matching sanitized Lighthouse JSON is in the same local, Git ignored folder.

## Authenticated browser results

- **Real email OTP.** The authorized recipient confirmed receipt. After the origin fix, the local request and verification endpoints both returned HTTP 200. Chrome loaded the authenticated Creator Analytics, Profile, and Settings pages. A later verification returned HTTP 400. The monitor did not read request bodies or codes.
- **Password login.** The isolated browser regression signed up and signed back in as both roles using normal password forms, including the optional Creator onboarding skip. The real staging Creator session in this pass used email OTP.
- **Connected analytics.** Chrome rendered existing history charts at 1,440 and 390 px without document overflow. The 90-day Insights request returned HTTP 200. Verified values, unavailable daily metrics, lifetime media totals, and the empty recent media state appeared separately. Profile and Settings returned HTTP 200 and displayed the existing connection. The final read-only database check found the same three verified snapshots and unchanged latest sync timestamp. The most recent successful log finished at **15:48:08 IST on December 11**. The account's last-success field was set at **15:47:49 IST** on the same day.
- **Staging evidence limits.** The Overview capture coincided with navigation to Discover Campaigns and is excluded as Overview evidence. Recorded HTTP errors in the connected browser were the earlier 403 responses and the later 400 verification response. A forced Insights error was not exercised on the connected account.

## Isolated workflow results

The browser regression passed campaign creation through the form, publishing, editing, Creator discovery, applications, Brand review, acceptance and rejection, and the linked collaboration record. It verified INR amounts in storage and on the campaign details page. It also checked saved creators, a campaign invitation, and exclusion of the unverified test account from verified rankings.

The Brand opened the conversation and the Creator replied through the mobile UI. Both roles retrieved the messages in order. An unrelated Creator could neither read nor send into the conversation. Both roles’ APIs rejected the other role. A screenshot showed mobile clipping after the Creator sent a reply. The layout now constrains each panel and scrolls only the message history. The final browser regression passed the Creator panel overflow assertion after sending. A separate Brand check returned HTTP 200 at 390 px, with message history matching its container width and zero horizontal scroll. The final workflow reported no uncaught page errors or API 5xx responses.

The Creator can reply to a Brand conversation. Creator-initiated new conversations and unread indicators remain unavailable. The message model has a read flag, but the reviewed inbox code does not mark messages read or expose an unread count in the thread.

## Test summary and release requirements

| Check | Result |
|---|---|
| Instagram, authentication, and homepage unit suites | 54 + 4 + 3 passed, including the local origin regression |
| TypeScript and ESLint | Passed |
| Production build | Passed with an isolated output directory |
| Isolated browser regression | Passed end to end after the mobile fix, including the Creator panel width assertion and a separate Brand inbox check. |
| Prisma migration reconciliation | Nine migrations applied on a fresh local database. The schema diff after reconciliation was empty. |

1. Upgrade Next.js to a supported, patched release and rerun the functional and security checks.
2. Verify and back up the intended deployment database. Review and approve the additive migration for that target before applying it. Check the migrated app before promoting the release.
3. Keep payments outside the release scope unless a processor, sandbox verification, and transaction handling are implemented. Clarify the Brand-first messaging workflow and lack of an unread indicator.
4. Fix the password form’s measured contrast issue and recheck indexing on the intended hostname. The Instagram settings snapshot caption described fresh partial data as a successful sync, while the separate status correctly reported partial.
5. Review concurrent application acceptance. The current handler updates the application before creating the collaboration. The browser regression verified sequential acceptance.
6. Set the canonical HTTPS origin, production auth secret, approved Meta callbacks, Instagram encryption key, and verified production mail sender. Verify deployed OTP and OAuth under that hostname before removing any access gate or enabling schedules.

Connected browser evidence includes [Analytics at 390 px](../artifacts/ui-redesign/release-qa/connected-analytics-390.png), [Analytics at 1,440 px](../artifacts/ui-redesign/release-qa/connected-analytics-1440.png), [Creator Profile at 390 px](../artifacts/ui-redesign/release-qa/connected-profile-390.png), and [Instagram Settings at 390 px](../artifacts/ui-redesign/release-qa/connected-settings-390.png). Isolated evidence includes the [published campaign](../artifacts/ui-redesign/release-qa/isolated-published-campaign.png), [Creator mobile messages](../artifacts/ui-redesign/release-qa/isolated-creator-messages-mobile.png), and [Brand mobile messages](../artifacts/ui-redesign/release-qa/isolated-brand-messages-mobile.png).

The disposable PostgreSQL server was stopped and the test databases and temporary credentials were removed. The guarded staging app remains available on loopback port 3031.
