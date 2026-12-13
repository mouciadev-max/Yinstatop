# Yinstatop Independent User Beta Deployment Report

**Status checked:** 13 December 2026 (Asia/Kolkata)
**Deployment status:** Prepared locally; not deployed
**Target Vercel project:** `yinstatop-staging`

## Summary

The existing Next.js application builds successfully in an isolated production build directory. Prisma validation and client generation pass, all current Instagram, authentication, and public-homepage unit tests pass, and the Instagram configuration preflight passes against `.env.staging` without printing values.

No Vercel deployment was created. The Vercel CLI is not installed or authenticated, and there is no connected Vercel session available to this workspace. More importantly, the existing Neon staging database contains real staging user/account data. It must not be exposed to independent users. The owner explicitly required approval before creating a separate beta database or exposing the current staging database. No database branch/project was created and no migration was run.

## Changes prepared

- Added a Prisma 7 `postinstall` generation step so clean Vercel builds generate the client from the checked-in schema.
- Capped the manual Instagram sync function at 60 seconds, within Vercel Hobby's configurable ceiling. Hosted staging should set `INSTAGRAM_SYNC_DEADLINE_MS=50000` so work finishes before the platform limit.
- Added `EMAIL_OTP_ENABLED` and serverless sync deadline to safe environment templates; the templates contain no values.
- Hardened `.gitignore` for local environment files, private historical reports/screenshots, local test artifacts, and the untrusted executable `src/app/dashboard/brand/campaigns/odd/output/even.exe`. The executable was not run or deleted.
- Replaced the tracked TypeScript Next config with the tested `.mjs` config already present in the working tree.

## Validation results

| Check | Result |
| --- | --- |
| Staging database identity | Read-only check confirmed the configured staging database and approved branch. |
| `npm run test:instagram` | Passed, 54/54. |
| `npm run test:auth` | Passed, 4/4. |
| `npm run test:public-homepage` | Passed, 3/3. |
| `npx tsc --noEmit` | Passed. |
| `npm run lint` | Completed, 0 errors and 26 warnings. Warnings include unused code in existing dashboard/navigation components. |
| `npx prisma validate` | Passed. |
| `npx prisma generate` | Passed with Prisma 7.10.1. |
| Isolated `next build` | Passed with Next.js 14.2.35. Build output was created in `.next-vercel-check` and then removed. It performed read-only staging page-data queries; no migrations or application writes were run. |
| `npm run instagram:check` | Passed; variables and Unified Login configuration validated without displaying values. Scheduled sync secret remains unset. |
| Dependency audit | The workspace `npm audit` check reported zero advisories. |
| Secret scan | No real secret values were found in the publish candidate; one match was limited to synthetic test fixtures. |
| Callback reachability check | Not run against the old public tunnel because its previously verified monthly bandwidth limit blocks public access. Hosted callback checks require a Vercel deployment URL. |
| Browser screenshots | None captured; no Vercel URL is available yet. |

The build output showed the public pages, Creator/Brand dashboards, authentication routes, and Instagram routes as dynamic server-rendered routes where expected. Next.js emitted expected dynamic-route diagnostics while enumerating API routes and PostgreSQL emitted an SSL-mode compatibility warning. Neither prevented the build.

## GitHub and Vercel

- Repository: `https://github.com/mouciadev-max/Yinstatop`
- Branch: `main`
- Local base commit before this deployment preparation: `13a0291fb96d96e962368afede595e6380c1ac11`
- Remote `main` was previously confirmed at the same base commit.
- Deployment-preparation source commit: `21ffae24d66f51c2f5b357a28de1f1da6d32ddfe` (`feat: prepare Yinstatop for independent user beta deployment`); pushed to `origin/main` together with the status-report update.
- Vercel project: not created or linked; CLI is unavailable and no Vercel authentication is present.
- Deployed hostname and commit: none.

### Proposed Vercel project settings

- Framework: Next.js (auto-detected)
- Root directory: repository root
- Package manager: npm, from `package-lock.json`
- Install: Vercel default `npm install` (runs `postinstall: prisma generate`)
- Build: `npm run build`
- Node.js: select 22.x in project settings for a stable runtime compatible with this application and Prisma 7; Vercel currently also supports 24.x.
- Do not use a build command containing `prisma migrate deploy`.
- Use the Neon pooled connection endpoint for the isolated beta database.
- Keep the app's sync route at the configured 60-second platform ceiling and set the application deadline below it.

Vercel's Hobby plan is described for personal, non-commercial use. Because Yinstatop is a marketplace intended for independent Creators and Brands, confirm plan eligibility; a paid plan may be required. No paid plan or resource was purchased. See [Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [Vercel function duration limits](https://vercel.com/docs/functions/configuring-functions/duration), and [Vercel Hobby plan](https://vercel.com/docs/plans/hobby).

## Environment variables

Set these in Vercel's encrypted Environment Variables panel after the isolated beta database and final hostname are approved. Values are intentionally omitted.

**Required for the current Unified Login and verified-email flows:**

- `DATABASE_URL` — pooled endpoint for the isolated beta database only.
- `AUTH_SECRET`
- `APP_URL` — final HTTPS Vercel hostname.
- `INSTAGRAM_REDIRECT_URI` — exact final OAuth callback URL below.
- `RESEND_API_KEY`
- `AUTH_FROM_EMAIL` — sender on a Resend-verified Yinstatop domain for external-user mail.
- `EMAIL_OTP_ENABLED=1`
- `INSTAGRAM_AUTH_PROVIDER=meta_unified`
- `META_APP_ID`
- `META_APP_SECRET`
- `META_CONFIG_ID`
- `META_API_VERSION`
- `INSTAGRAM_TOKEN_ENCRYPTION_KEY` — preserve the key paired with any encrypted tokens; use a separate key for a clean beta database.
- `INSTAGRAM_WEBHOOK_VERIFY_TOKEN` — use the registered webhook token, entered only in Vercel's secret UI.

**Recommended/optional settings:**

- `INSTAGRAM_SYNC_DEADLINE_MS=50000` for the 60-second sync function limit.
- `INSTAGRAM_API_TIMEOUT_MS` only if an explicit API request timeout is needed.
- Leave `INSTAGRAM_SYNC_SECRET` empty to keep scheduled synchronization disabled.
- Leave `YINSTATOP_STAGING_MODE`, `STAGING_ACCESS_USERNAME`, `STAGING_ACCESS_PASSWORD`, and `STAGING_EMAIL_ALLOWLIST` unset on the public beta deployment. Normal app authentication remains enabled; the local staging-only gate must not block invited public testers.
- `NEXT_PUBLIC_API_URL` is optional; same-origin API requests are used when empty.

Do not reuse the local production `.env` or the existing real-user staging database credentials for this deployment.

## Database safety

- A read-only identity query confirmed the current local staging target remains the approved Neon staging database/branch.
- No production database was connected to by deployment checks.
- No database writes, seeds, resets, or migrations were performed.
- The existing staging target must remain private. Create a clean beta database with no copied user/Creator/Brand/campaign/Instagram records, then separately approve and apply the repository migrations to that target before its first public deployment.
- The application build contains no automatic migration command. Prisma Client generation is not a database migration.

## Email readiness

The local staging sender is restricted to the existing staging allowlist and must not be reused for external testers. Before public signup, verify a Yinstatop sender domain in Resend, create a beta-specific Resend API key, and set `AUTH_FROM_EMAIL` to that verified sender. Do not send a delivery test until explicitly approved.

## Meta callbacks after Vercel assigns a hostname

Replace `<assigned-host>` with the actual deployment hostname. Do not copy these placeholders into Meta yet; do not change the existing ngrok callback until the hosted flow is verified.

- Website URL: `https://<assigned-host>`
- App domain: `<assigned-host>`
- OAuth redirect: `https://<assigned-host>/api/auth/instagram/callback`
- Webhook callback: `https://<assigned-host>/api/instagram/webhook`
- Deauthorization callback: `https://<assigned-host>/api/instagram/deauthorize`
- Data deletion callback: `https://<assigned-host>/api/instagram/data-deletion`
- Privacy policy: `https://<assigned-host>/privacy`
- Data deletion status: `https://<assigned-host>/data-deletion`

The active integration is Meta Unified Login; `META_CONFIG_ID` defines its permission set. Keep `instagram_basic` and `instagram_manage_insights` only. Do not add Instagram messaging permission because messaging is not implemented. Once a hostname exists, manually add it to the Meta app domains and the Unified Login configuration's exact redirect allowlist. The app has previously been configured in Development mode; public authorization by independent external Creators remains unverified and depends on Meta permission Advanced Access/App Review and any applicable Business Verification/Tech Provider requirements. App mode and access status must be confirmed in Meta Dashboard before inviting external Creator OAuth testers.

## Independent user testing

**Creator:** register, verify email, sign in, use optional Instagram onboarding, connect only an eligible account they own, authorize through Meta, then review the account data Yinstatop retrieves. Manual profile values remain labelled self-reported and are excluded from verified rankings.

**Brand:** register, verify email, sign in, create a campaign in INR, publish it, browse eligible Creators, and review applications. Do not create persistent test records in the current staging database. Creator metrics must remain subject to their existing privacy preference.

The website has not been opened in a browser at a hosted URL. No independent Creator or Brand registration, email delivery, hosted OAuth, or live Meta callback is claimed as tested.

## Remaining blockers and required owner actions

1. Approve a separate empty beta database resource (and any associated cost) rather than expose the current staging database; separately approve applying migrations to that beta database.
2. Authenticate Vercel normally and create/connect `yinstatop-staging` to the existing GitHub repository.
3. Confirm Vercel plan eligibility/cost for external SaaS beta testing.
4. Set the approved beta environment variables securely; verify a Resend sender domain and configure its key/sender.
5. Obtain the actual Vercel hostname, then approve and enter Meta website/domain/OAuth/webhook/deauthorization/data-deletion URLs. Preserve the ngrok configuration until hosted OAuth works.
6. Confirm Meta Advanced Access, App Review, Development/Live mode and external customer-owned Business Portfolio behavior; no public external Creator OAuth success is claimed.
7. Run hosted callback, webhook, email, signup/login, Creator/Brand browser, responsive and privacy tests after the deployment gates are resolved.

## Rollback

For application issues, use Vercel's deployment history to promote the last verified deployment or redeploy the previous commit. For source rollback, create a normal revert commit; never force-push. Keep the isolated beta database available for investigation, and do not reset it. Because no migration was applied by this preparation, no schema rollback is needed.
