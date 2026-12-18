# Local authentication verification

Verified 15 December 2026 on `feat/professional-ui-redesign`. The starting revision was `87a69d94061d161ed09d835bbf7daea6d5812215`.

## Results

| Area | Result |
| --- | --- |
| Creator signup and live email | Resend reported both the verification email and the sign-in code delivered to the registered Gmail address. The verification link activated the Creator on Neon beta. The sign-in code was issued once, accepted, and persisted as consumed. Invalid and expired or consumed codes were rejected. Inbox placement still needs confirmation from the recipient. |
| Creator browser session | Password sign-in, the dashboard, session persistence after reload, logout, and guest redirection passed in Chrome. Optional Instagram onboarding opened the guidance and help, showed the self-reported label, and allowed Cancel and Skip. |
| Brand signup and email verification | A new Brand registered at a 390 px viewport using captured mail and disposable PostgreSQL. Sign-in was refused while verification was pending. The native verification form returned HTTP 303, established the Brand session, and opened the Brand dashboard. Email-code sign-in, replay rejection, role protection, and logout passed. |
| Campaign lifecycle | The Brand browser workflow created and published a campaign, checked its INR budgets, edited it, and verified that the guest homepage displayed the published title. The newly email-verified Brand also published a campaign that appeared to guests. Creator discovery, applications, acceptance and rejection, saved creators, and messaging role boundaries passed. |
| Public Rankings and Campaigns | Browser checks passed at 390, 768, and 1440 px. Navbar links scrolled to their sections, each section showed up to four eligible entries, and requests for protected details preserved the sign-in destination. Fixtures proved that drafts, expired campaigns, and Creators without valid consent were excluded. |
| Ranking consent | The consent endpoint rejected guests, Brand sessions, and foreign origins. An eligible Creator session created consent, and revocation removed the corresponding consent record. |
| Authentication error handling | Isolated mail capture exercised a failed signup delivery and retry. Checks also covered incorrect passwords, duplicate accounts, concurrent use of a verification link, OTP expiration, resend cooldown, incorrect codes, and replay. |
| Development logs | Raw standard output and error output for signup, verification, logout, and OTP were checked against the exact synthetic password, verification token, OTP, test API key, and disposable database password. No known test secret matched. A prior development run printed a temporary QA password. Server Action argument logging was disabled, token-bearing request URLs were excluded from request logs, and the old password was retired and rejected with HTTP 400. |

The verification page uses `strict-origin`. Chrome sends the form’s origin for the CSRF check, and the verification token stays out of the `Referer` header. The browser regression covers the native form submission.

## Checks

- Unit tests passed across Instagram, authentication, and the public homepage. The suites passed 55, 5, and 3 tests respectively.
- All three repository browser tests passed. Captured-mail Brand browser checks and the hosted-style authentication checks passed separately.
- TypeScript, ESLint with the repository’s configured scope, and Prisma validation passed.
- A fresh Next.js 16.5.1 production build completed with Webpack and the disposable loopback database. The font download required retries before compilation succeeded.
- All ten Prisma migrations applied to a new disposable loopback database. Neon beta already had all ten migrations applied.
- The npm dependency audit reported zero advisories at every severity.
- A scan of the Git history and reviewed index checked common credential formats and compared against locally configured sensitive values. It found no matches. Environment files, mail capture files, and generated QA artifacts are excluded from the commit.

## Local operation and Vercel preparation

The existing Windows checkout has an ignored local restart launcher. Run this PowerShell command to restart port 3131. The launcher verifies an existing listener belongs to the beta process before stopping it, then repeats the Neon beta identity check.

```powershell
node 'D:\ROSHAN\Yinstatop\yinstatop\.next-beta-verify\restart-local-beta.mjs'
```

The running app is available at <http://127.0.0.1:3131>. The existing verified Creator account remains available through email-code sign-in. The Brand, mail-capture, and campaign fixtures ran against disposable loopback PostgreSQL.

For protected Vercel deployment, select this feature branch and the reviewed commit. Set `APP_URL` to the deployment’s exact HTTPS origin, use the isolated Neon beta connection and beta-specific `AUTH_SECRET`, and keep Deployment Protection enabled. Configure `RESEND_API_KEY`, `AUTH_FROM_EMAIL`, and `EMAIL_OTP_ENABLED=1` for the protected environment when the sender is ready. Keep scheduled Instagram synchronization disabled.

Brand email delivery was exercised through isolated capture. `onboarding@resend.dev` supports a real test to the registered Resend address. Independent testers require an app sender on a verified Resend domain. Live Meta authorization requires its registered public HTTPS callback and consent, so it remains untested in the loopback environment. [Resend testing sender restrictions](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)

## Brevo integration and Preview origin update (18 December 2026)

The transactional email service now selects Brevo or Resend through `EMAIL_PROVIDER`. Brevo uses its server-only API key, verified sender configuration, and a stable idempotency UUID for each verification or OTP challenge. Existing database-backed cooldowns, verification expiry, single-use protection, and sessions remain in place. A transport timeout leaves acceptance uncertain, so the application waits for an explicit resend instead of automatically submitting the message to either provider again. The application records only the provider and acceptance outcome, with delivery tracked separately through Brevo transactional logs.

The protected Preview now recognizes the actual deployment and branch HTTPS origins supplied by Vercel. The production origin is still required for production requests. Local-only testing uses `http://127.0.0.1:3131`. The preview request check compares the request origin against the exact trusted deployment identities and rejects unrelated origins.

Configure these server variables in the Vercel Preview environment for this branch:

| Variable | Value |
| --- | --- |
| `EMAIL_PROVIDER` | `brevo` |
| `BREVO_API_KEY` | Existing restricted transactional API key in the ignored beta environment |
| `BREVO_SENDER_EMAIL` | The verified Brevo sender address |
| `BREVO_SENDER_NAME` | `Yinstatop` |
| `EMAIL_OTP_ENABLED` | `true` (the existing `1` format also works) |
| `APP_URL` | Exact Preview branch HTTPS origin |

The Vercel beta import file uses the Preview URL, and the local beta file uses the loopback origin. Enable Vercel's system environment variables so deployment and branch URLs are available. Keep Deployment Protection active and use the verified beta database. The original production domain remains the canonical origin for production. [Vercel system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables)

The free Gmail sender may appear under a different sender domain because Brevo rewrites free-address senders. The provider's delivery event indicates recipient-mail-server acceptance. Inbox or spam placement requires the recipient's confirmation. [Brevo sender requirements](https://help.brevo.com/hc/en-us/articles/14925263522578-Comply-with-Gmail-Yahoo-and-Microsoft-s-requirements-for-email-senders)

### Live beta verification results

All five authorized transactional messages received HTTP 201 from Brevo and a delivery event. The existing Creator received one OTP. The two Gmail aliases each received one signup verification link and one OTP. The provider message logs contained exactly these messages, and the verified beta database contains all three distinct accounts, the corresponding Creator or Brand profiles, and consumed login challenges. The existing Creator was preserved. Both new accounts passed duplicate-email rejection, verification, password sign-in, OTP sign-in, dashboard access, logout, and role protection in Chrome. Creator onboarding allowed Skip. The verified Brand published a campaign visible on the guest homepage, which was returned to draft after the test.

The delivery log reported a sender under `brevosend.com`, confirming the free Gmail sender rewrite. The recipient confirmed that messages for both aliases arrived in the Inbox. The aliases share the registered Gmail mailbox, so delivery to a separate mailbox remains untested. Live Instagram authorization still requires its existing public HTTPS callback and consent. Password recovery and other outbound notification email workflows are absent from the current application.

The newly built production application accepted the configured Preview origin and returned HTTP 400 for deliberately invalid email input. Production and unrelated origins returned HTTP 403 in that Preview simulation. The existing hosted Preview returned HTTP 401 through Vercel Deployment Protection, so post-deployment testing requires an authorized Preview browser session.

The isolated production authentication suite also simulated a Brevo HTTP 503 during new Creator signup. The pending account remained recoverable, the resend form sent a replacement challenge, verification succeeded, and the OTP expiry, replay, concurrent verification and ranking-consent checks passed. The capture transport prevented real outbound emails during this test.

All 66 unit tests passed, along with TypeScript, targeted ESLint, Prisma validation on the disposable database, and the production build. The dependency audit identified a newly published moderate `semver` advisory. The two affected development-only lockfile entries were updated to the patched versions 6.3.2 and 7.8.6. The audit then reported zero vulnerabilities. [GitHub advisory](https://github.com/advisories/GHSA-rfgr-cjwv-66j6)
