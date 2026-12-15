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
