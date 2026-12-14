# Yinstatop production deployment verification

December 14, 2026 · India Standard Time

**Release recommendation** Keep the release candidate in a protected Vercel Preview. The current production hostname still serves the broken deployment. Production acceptance requires a verified beta database, confirmed deployment source, and successful delivery and verification from the public sender.

## Live findings

| Area | Result on `https://yinstatop-theta.vercel.app` |
| --- | --- |
| Canonical origin | Guest requests to both dashboards redirected with HTTP 307 to `https://yinstatop-beta.vercel.app/login`. A request to the Instagram callback without OAuth parameters also redirected there. The two distinct origins explain why a same-origin browser request to `theta` failed the application's canonical origin check. The Vercel dashboard value itself has not been inspected. |
| Email sign-in | An invalid email sent with the legitimate `theta` Origin returned HTTP 403 `Invalid request origin`, before email validation or delivery. A foreign origin also returned 403. No valid email address or live OTP was sent. |
| Password sign-in | A randomly generated, nonexistent `.invalid` account returned HTTP 400 `Sign-in is temporarily unavailable. Please try again.` In the matching repository code an absent account returns `Invalid email or password.` The symptom points to a failed account lookup. A missing column, a missing table, and connection or configuration errors require different corrections. Private Vercel logs are needed to identify the exact exception. |
| Signup | The reported temporary registration error matches the signup account lookup catch in the original source. No real registration was submitted before the target database was identified. The exact hosted exception remains unverified. The original source's normal signup also skipped verification entirely. |
| Homepage | Fresh Chrome at 1,440 px showed a dashboard search, `CR` avatar and Creator label, with no public navigation. The behavior and Hero text match the older `main` source, whose public `Navbar` renders a dashboard header with a fallback Creator identity. At 390 px Chrome logged React 418 and 423. The older header branches on `window.innerWidth` during render, consistent with the mobile hydration mismatch. Rendering similarity establishes that the reviewed feature-branch UI is absent. It does not identify the deployed Git commit. |
| Other public pages | `/login`, `/signup`, `/privacy` and `/data-deletion` returned HTTP 200. Public homepage had no document horizontal overflow at 320, 360, 390, 768, 1024, 1440 and 1920 px. Login, signup and privacy fit at 390 px. These checks do not establish that the forms work. |
| Instagram endpoints | OAuth callback returned HTTP 307 to the wrong canonical host. Webhook returned HTTP 403 to a GET without a verification challenge. Deauthorization and data deletion API routes returned HTTP 405 to GET because they accept signed POSTs. The privacy policy and data deletion information page returned HTTP 200. No live OAuth, webhook registration, data deletion or synchronization was triggered. |

Guest screenshots from the actual deployment are stored locally in the Git-ignored evidence directory. [Desktop homepage](../artifacts/ui-redesign/production-deployment-qa/live-home-1440.png) · [Mobile homepage](../artifacts/ui-redesign/production-deployment-qa/live-home-390.png) · [Mobile login](../artifacts/ui-redesign/production-deployment-qa/live-login-390.png) · [Mobile signup](../artifacts/ui-redesign/production-deployment-qa/live-signup-390.png) · [Mobile privacy](../artifacts/ui-redesign/production-deployment-qa/live-privacy-390.png)

## Deployment identity and database

- GitHub `mouciadev-max/Yinstatop` reported `main` at `7db9af406f1aca1d8d73fb435ab8514e865386ab` and the previously published redesign at `0d04b35fe0660f8a62be8d9ce5a1af0bac06e70c`. The `roshank004/Yinstatop` Git query returned no branch refs. The live source and log links redirect to the Vercel deployment dashboard, and no authenticated Vercel project is connected to the workspace. The live repository, branch, SHA, installed Next.js version, runtime logs and deployed target have yet to be confirmed. Original `main` declares Next.js 14.2.35 and the release candidate pins Next.js 16.5.1. [Vercel deployment source and build logs](https://vercel.com/docs/builds/build-features#special-paths) · [Next.js support policy](https://nextjs.org/support-policy)
- Approved hosted target is Neon project `yinstatop-beta` (`solitary-paper-20639286`), branch `br-polished-butterfly-becvg7v2`, database `neondb`. Both local beta files are ignored. The public canonical origin and callback are prepared there. The connection URL is still empty, so no hosted table counts, migration status, or endpoint isolation can be certified. No hosted migration or write was executed. The staging account and database were untouched.
- On a fresh, disposable PostgreSQL 18.7 database, Prisma successfully applied all nine checked-in migrations. The final migration is `20261214000000_reconcile_campaign_fields`, which adds the absent `Campaign.maxFollowers`, `minBudget`, and `maxBudget` columns with `NOT NULL DEFAULT 0`. It preserves existing columns and values. No new migration was needed for the auth fix. [Beta migration and deployment procedure](./vercel-beta-readiness-report.md)

## Source corrections

- `src/lib/auth/csrf.ts` and the login, signup and logout JSON route handlers require an exact canonical Origin for writes. Configuration is independent of client `Host` and forwarded headers. The existing guarded nonproduction loopback exception remains. The React app uses same-origin requests and Next.js server actions.
- `src/app/actions/auth.ts`, `src/lib/auth/signup-verification.ts`, the email verification page and its route use one atomic Prisma user/profile creation and the existing `EmailVerification` model. Hosted signup stores an expiring token digest and sends a verification link. Instagram remains optional. Pending users have no session. A retry requests a fresh link after validating signup credentials and applying cooldown and rate limits. It preserves existing credentials and associates only the original account with the verification request. The link requires the password set at signup. Successful verification consumes the token once, records verified email state and returns a 303 to the role-specific destination. Mail failure after signup leaves the account recoverable. Password login distinguishes verified state, invalid credentials and service unavailability with sanitized server diagnostics.
- `src/app/api/auth/email-code/request/route.ts` now checks mail configuration and sends codes only to eligible verified accounts. Unknown addresses receive the generic response without triggering email. The code flow keeps existing HMAC protection, expiry, retry and attempts limits. Internal errors before delivery return service unavailable instead of implying a code was sent. [Resend sending domain requirements](https://resend.com/docs/dashboard/domains/introduction)
- `src/app/page.tsx`, the public navbar and homepage sections preserve the public layout for authenticated and guest users. Navigation includes Home, Rankings, Campaigns, For Creators and For Brands with real destinations. Guests get the logo, Log in and Get started. Signed-in visitors get their correct workspace action. Only the stored role crosses into the navbar. Published, open campaign previews show a small allowlisted set of fields. Empty and failed queries have distinct states. Existing verification and sharing eligibility for creator data is preserved.

## Candidate verification

| Check | Result |
| --- | --- |
| Automated | Instagram 55/55, authentication 5/5, homepage 3/3. Prisma validation, TypeScript and ESLint passed. Next.js 16.5.1 production compilation passed in isolation. Both full and production-only npm audits reported zero vulnerabilities. |
| Authenticated browser | The isolated Creator/Brand regression passed password signup, sign-in and logout, campaign publishing, discovery, applications, collaboration, messaging and role boundaries. |
| Public browser | The final local candidate passed navigation, logo and authentication actions, actual published test campaign previews, and no horizontal overflow at 320, 360, 390, 768, 1024, 1440 and 1920 px. It also passed mobile anchor navigation and the four narrow public pages, without page errors or HTTP 5xx. At tablet widths the mobile menu now avoids the 768 px overflow reproduced with the full desktop navigation. [Local mobile candidate](../artifacts/ui-redesign/production-deployment-qa/local-candidate-home-390.png) · [Local desktop candidate](../artifacts/ui-redesign/production-deployment-qa/local-candidate-home-1440.png) |
| Verified signup and OTP | A separate localhost run used the real application and PostgreSQL with a local-only mail capture. It verified Brand and Creator registration, no session before verification, one winner for concurrent verification, `Secure` and `HttpOnly` session cookies, recovery after a simulated provider 503, same-origin acceptance, foreign-origin rejection, duplicate signup, wrong password, wrong OTP, OTP expiry, resend cooldown and replay rejection. Unknown addresses received the generic reply without sending mail. This test did not reach Resend. |
| Beta configuration | The Instagram check explicitly loaded `.env.vercel.beta`. The canonical origin and OAuth callback matched. The local Meta settings passed format checks and scheduled sync was disabled. The overall check failed because `DATABASE_URL` was empty. Resend key and sender were also absent. These checks do not authenticate the Meta app or prove that the settings are in Vercel. |

## Resend and DNS

Public DNS returned `NXDOMAIN` for the expected Resend return-path and DKIM labels. The parent `mouciaintelligence.com` has public NS records. With the default `send` return-path the missing records are:

| Type | Name | Value |
| --- | --- | --- |
| TXT | `resend._domainkey.mail.mouciaintelligence.com` | Copy the assigned DKIM record exactly from Resend. |
| TXT | `send.mail.mouciaintelligence.com` | Copy the SPF value exactly from Resend. |
| MX | `send.mail.mouciaintelligence.com` | Copy the assigned mail exchange target and priority from Resend. |

In **Resend → Domains**, add or open `mail.mouciaintelligence.com`. If the domain uses a custom return-path or selector, the names displayed by Resend take precedence over the defaults above. In the DNS provider for `mouciaintelligence.com`, add the displayed records. Some DNS editors expect relative names and add the zone suffix automatically. Return to **Resend → Domains → Verify DNS Records**. After **Verified** appears, use **API Keys → Create API Key → Sending access** for this domain and place that key in Vercel. Prefer disabling link tracking on transactional verification emails. Use `Yinstatop <no-reply@mail.mouciaintelligence.com>` as `AUTH_FROM_EMAIL` only once verified. The local beta configuration supplied no Resend key. API permissions, the dashboard verification state, mail logs and delivery to an external mailbox were not verified. [Resend domain setup](https://resend.com/docs/dashboard/domains/introduction)

## Vercel deployment steps

1. Sign in to [Vercel](https://vercel.com/dashboard), open the project owning `yinstatop-theta.vercel.app`, and check **Settings → Git → Connected Git Repository**. Open **Deployments → active production deployment → Source**. Record the repository, branch and SHA. Open **Build Logs** to confirm the reported Next.js and Node versions. In **Logs**, filter to Production and the failing POST paths. Record only the sanitized auth phase and Prisma or Vercel error code. The guest probes established the symptoms without exposing private logs. [Build logs](https://vercel.com/docs/deployments/logs) · [Runtime logs](https://vercel.com/docs/logs/runtime)
2. In Neon, use **Project → Connect** on the approved project and branch. Save its pooled URL in the ignored `.env.beta` as `DATABASE_URL`, and obtain the direct connection for the same compute for the CLI migration run. Compare the two server-reported identities with the approved branch and confirm segregation from staging before running `prisma migrate status`, reviewing pending migration checksums and applying `prisma migrate deploy`. Then confirm schema status and compatibility. Do not attach a different Neon integration to Vercel that could override the beta URL. [Neon connection strings](https://neon.com/docs/connect/connect-from-any-app)
3. In **Settings → Build and Deployment**, use **Next.js**, repository root, **Node.js 24.x**, install `npm ci`, build `npm run build`, and the default output directory. Apply migrations separately before the protected deployment. The feature branch configuration disables Vercel Git auto-deployment.
4. In **Settings → Environment Variables**, set these values for the correct scope. First use a protected Preview with `APP_URL` set to the stable HTTPS host of that Preview and the matching callback. For Production on approval, use the exact values below. Do not reuse a stale deployment URL or a temporary tunnel. Changes to environment variables require a fresh deployment. [Vercel environment settings](https://vercel.com/docs/environment-variables) · [Vercel redeploy](https://vercel.com/docs/deployments/managing-deployments#redeploy-a-project)

| Variable | Production values or secure source |
| --- | --- |
| `APP_URL` | `https://yinstatop-theta.vercel.app` |
| `DATABASE_URL` | Verified pooled `neondb` connection from the approved beta branch |
| `AUTH_SECRET` | Beta-specific signing secret already provisioned in the ignored beta file |
| `RESEND_API_KEY` | Domain-scoped Sending access key |
| `AUTH_FROM_EMAIL` | `Yinstatop <no-reply@mail.mouciaintelligence.com>` after verification |
| `EMAIL_OTP_ENABLED` | `1` after Resend is ready |
| `SIGNUP_EMAIL_VERIFICATION_REQUIRED` | `1`. Vercel builds with its system variables also enforce this for new users. |
| `INSTAGRAM_AUTH_PROVIDER` | `meta_unified` |
| `META_APP_ID`, `META_APP_SECRET`, `META_CONFIG_ID`, `META_API_VERSION` | Credentials and supported version from the same approved Meta app and Unified Login configuration |
| `INSTAGRAM_REDIRECT_URI` | `https://yinstatop-theta.vercel.app/api/auth/instagram/callback` |
| `INSTAGRAM_TOKEN_ENCRYPTION_KEY` | Beta-specific key from the ignored beta file |
| `INSTAGRAM_WEBHOOK_VERIFY_TOKEN` | Token paired with the approved webhook configuration |
| `INSTAGRAM_SYNC_DEADLINE_MS` | `50000` for manual synchronization |

Leave `INSTAGRAM_SYNC_SECRET`, `NEXT_PUBLIC_API_URL`, `YINSTATOP_STAGING_MODE`, `YINSTATOP_LOCAL_ONLY`, `YINSTATOP_E2E` and all `STAGING_*` settings unset. Leave out `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` and `INSTAGRAM_API_VERSION` for Unified Login. Keep cron unconfigured. The local `NEON_BETA_BRANCH_ID` and direct connection remain local migration settings. Verify system environment variables and keep deployment protection enabled.

5. In **Settings → Deployment Protection**, turn on **Vercel Authentication** for Preview. In **Deployments → Create Deployment**, choose the reviewed candidate commit from the confirmed repository and branch. Use a protected Preview first. Do not redeploy the older production commit or promote the new candidate before the acceptance checks. Keep the working production domain assignment under owner control. [Vercel Authentication](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication) · [Create from a Git ref](https://vercel.com/docs/git#creating-a-deployment-from-a-git-reference)

## Meta setup after approval

In the existing Meta app, add `yinstatop-theta.vercel.app` in **App Settings → Basic → App Domains**, use the website URL below and open the configured **Facebook Login for Business / Unified Login** configuration. Add the exact redirect under **Valid OAuth Redirect URIs**. Verify `instagram_basic` and `instagram_manage_insights` are configured. Check the dedicated Webhooks configuration and the existing deauthorization and data-deletion settings before replacing any callbacks shared with staging. Preserve them until the change is specifically approved. [Meta Business Login setup](https://developers.facebook.com/docs/facebook-business-extension/fbe/get-started/business-login/)

| Setting | URL |
| --- | --- |
| Website | `https://yinstatop-theta.vercel.app/` |
| OAuth | `https://yinstatop-theta.vercel.app/api/auth/instagram/callback` |
| Webhook | `https://yinstatop-theta.vercel.app/api/instagram/webhook` |
| Deauthorization | `https://yinstatop-theta.vercel.app/api/instagram/deauthorize` |
| Data deletion | `https://yinstatop-theta.vercel.app/api/instagram/data-deletion` |
| Privacy policy | `https://yinstatop-theta.vercel.app/privacy` |
| Data deletion instructions | `https://yinstatop-theta.vercel.app/data-deletion` |

The callback, webhook and policy endpoints must be reachable by Meta on the selected host. Do not weaken Preview protection to test normal signup or password login. External professional account authorization remains conditional on Meta App Review, Advanced Access and app mode. No new Meta callback was registered.

## Remaining live acceptance

The active public deployment fails the navigation and origin acceptance checks. After migration and protected redeployment, use a fresh browser and explicitly authorized Creator and Brand test inboxes. Complete registration, actual Resend delivery and verification, password login, email-code delivery and verification, logout, role isolation, and the campaign/application and conversation workflows. Verify failure paths, mobile navigation, connection-optional Creator onboarding and the Meta callback hostname. Capture real hosted screenshots only after those workflows finish. Creator-initiated new conversations and unread indicators are outside the implemented messaging flow. Billing already labels payment actions unavailable.
