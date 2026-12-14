# Yinstatop Vercel beta readiness

December 14, 2026 (India Standard Time) · `feat/professional-ui-redesign`

## Framework and security

The release branch pins Next.js 16.5.1, React 19.3.1, React DOM 19.3.1, matching Next.js ESLint rules, and the Node.js 24 runtime line. Next.js 16 is Active LTS. The Next.js version exceeds the patched versions for the prior App Router denial-of-service issue and the later SVG image-optimization issue. The lockfile resolves `sharp` to 0.35.6. [Next.js releases](https://github.com/vercel/next.js/releases/tag/v16.5.1) · [Support policy](https://nextjs.org/support-policy) · [App Router advisory](https://github.com/vercel/next.js/security/advisories/GHSA-8h8q-6873-q5fj) · [Image optimization advisory](https://github.com/vercel/next.js/security/advisories/GHSA-2464-fhr4-w9xw)

The upgrade moves the existing request gate to `src/proxy.ts`, awaits query parameters on onboarding, email verification and data deletion, and sets the React automatic JSX runtime. The image host allowlist stays restricted to the application's existing hosts. Existing auth cookie attributes, OAuth, and Prisma adapter behavior carry forward.

The first registry audit reported six findings in the transitive dependency graph. Narrow npm overrides upgrade `cross-spawn`, Prisma CLI's `effect`, the TypeScript ESLint parser's `minimatch`, and Puppeteer's `ws` to patched versions. Prisma stays on 7.10.1. An audit after the overrides reported zero vulnerabilities. [Effect advisory](https://github.com/advisories/GHSA-7589-6fvf-x4pw) · [cross-spawn advisory](https://github.com/advisories/GHSA-w3gc-668g-rf8f) · [minimatch advisory](https://github.com/advisories/GHSA-3924-r96c-gp9w) · [ws advisory](https://github.com/advisories/GHSA-37g9-w4hg-h9qr)

## Verification results

| Check | Result |
| --- | --- |
| Clean install and Prisma Client generation | `npm ci` and Prisma 7.10.1 postinstall succeeded in an isolated source-only directory. |
| Dependency audits | `npm audit` and `npm audit --omit=dev` each reported zero vulnerabilities. |
| Static checks | TypeScript `--noEmit`, ESLint, and Prisma schema validation passed. |
| Unit regressions | Instagram 54/54, authentication 4/4, public homepage 3/3. |
| Production build | Next.js 16.5.1 Turbopack completed with the repository's PostCSS configuration. The isolated build used PostgreSQL on loopback and a test HTTPS origin. |
| Empty database HTTP smoke test | The six representative account, campaign, and Instagram tables contained zero application rows. Homepage, login, signup, privacy, email verification, and data deletion returned 200. The protected dashboard redirected to the configured HTTPS origin. Rankings and the unscheduled sync route returned 401 to unauthenticated requests. The fixture-only route returned 404. A local-origin test using the configured canonical origin reached input validation with HTTP 400. A foreign origin received HTTP 403. No mail was sent. |
| Authenticated Chrome regression | Passed Creator and Brand signup and sign-in, campaign publishing and applications, collaboration and messaging, and role and privacy boundaries. Synthetic records were confined to the disposable loopback database. |

The Windows smoke tests used the local Prisma schema engine from an existing install of the same version. The production and browser tests used the isolated dependency install, leaving the existing staging server's working installation in place. The browser run emitted a `pg` deprecation warning about queued client queries. The verified lockfile uses `pg` 8 and the workflow passed.

## Database status

| Target | Result |
| --- | --- |
| Intended hosted beta | Project `yinstatop-beta` (`solitary-paper-20639286`), branch `production` (`br-polished-butterfly-becvg7v2`), database `neondb`, supplied by the owner |
| Hosted verification and migrations | Blocked. The repository's ignored `.env.beta` has an empty `DATABASE_URL`. Endpoint isolation, server-reported branch, existing row counts, and migration status require a live beta connection. No hosted database connection or migration was attempted. |
| Disposable PostgreSQL 18.7 | Nine migrations pending before deploy and all nine completed afterward. Prisma reported an empty schema diff. The local `public` schema contained 32 tables, including Prisma migration history. |

The ninth migration, `20261214000000_reconcile_campaign_fields`, adds `Campaign.maxFollowers` (integer), `minBudget` and `maxBudget` (double precision), all with `NOT NULL DEFAULT 0`. It preserves existing values with `ADD COLUMN IF NOT EXISTS`. The `Campaign` foreign keys and indexes come from the existing migration chain and were checked through the schema comparison. The prior Prisma declaration for the Meta system-user index reconciles the tracked schema with the index already created by the Unified Login migration.

To unblock the hosted check, open the beta project in Neon, choose **Connect**, select branch `production` with ID `br-polished-butterfly-becvg7v2` and database `neondb`, enable pooling, and save the URL as `DATABASE_URL` in `D:\ROSHAN\Yinstatop\yinstatop\.env.beta`. Set `NEON_BETA_BRANCH_ID=br-polished-butterfly-becvg7v2`. For the CLI migration run, obtain the same endpoint's direct URL by disabling pooling in Neon Connect, or use the direct endpoint corresponding to that pooler. Pass the verified direct URL as `DATABASE_URL` to the Prisma CLI for that invocation, since `prisma.config.ts` reads that variable. Use the pooled URL for Vercel runtime. Verify the live branch and empty application tables through both URLs before running `npx prisma migrate status`, `npx prisma migrate deploy`, and `npx prisma migrate status` in the explicitly selected beta environment. Keep all database URLs out of shell history, log files, and Git. [Neon connection strings](https://neon.com/docs/connect/connect-from-any-app)

## Vercel setup after hosted database verification

Use a separate beta Vercel project. Select `mouciadev-max/Yinstatop` and the reviewed feature branch for a protected Preview. Use the repository root, **Next.js** framework preset, **Node.js 24.x**, **npm ci** for install, and **npm run build** for build. Leave the output directory at the framework default. `postinstall` generates Prisma Client. Apply migrations in a separate verified beta operation before building. This branch disables automatic Git deployments in `vercel.json`, so the push does not start a Vercel deployment. When approved, use **Deployments → Create Deployment** and select the verified branch or commit SHA. [Vercel runtime selection](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) · [Git deployment settings](https://vercel.com/docs/project-configuration/git-configuration) · [Manual deployment](https://vercel.com/docs/git#creating-a-deployment-from-a-git-reference)

In **Settings → Environment Variables**, scope these to the isolated project and to Preview for this branch. `.env.beta` and `.env.vercel.beta` are both Git-ignored. The import template already holds the beta-specific authentication and Instagram encryption keys. It is waiting for `DATABASE_URL`, `APP_URL`, `INSTAGRAM_REDIRECT_URI`, `RESEND_API_KEY`, and `AUTH_FROM_EMAIL`. Enter the confirmed values there before importing or enter them directly in Vercel. [Vercel environment variables](https://vercel.com/docs/environment-variables)

| Variable | Value or source |
| --- | --- |
| `DATABASE_URL` | Verified pooled beta connection to `neondb` |
| `AUTH_SECRET` | Existing beta-specific random key from `.env.beta` |
| `APP_URL` | Canonical stable beta HTTPS origin, with no path |
| `RESEND_API_KEY` | Beta sending key |
| `AUTH_FROM_EMAIL` | Sender on a Resend-verified domain that can deliver to independent testers |
| `EMAIL_OTP_ENABLED` | `1` after the sender and key are ready |
| `INSTAGRAM_AUTH_PROVIDER` | `meta_unified` |
| `META_APP_ID`, `META_APP_SECRET`, `META_CONFIG_ID`, `META_API_VERSION` | Values for the same approved Meta Unified Login app and configuration |
| `INSTAGRAM_REDIRECT_URI` | The canonical origin plus `/api/auth/instagram/callback` |
| `INSTAGRAM_TOKEN_ENCRYPTION_KEY` | Existing beta-specific encryption key from `.env.beta` |
| `INSTAGRAM_WEBHOOK_VERIFY_TOKEN` | Token paired with the approved beta Meta webhook configuration |
| `INSTAGRAM_SYNC_DEADLINE_MS` | `50000` for manual sync |

Leave `INSTAGRAM_SYNC_SECRET` unset and add no cron schedule. Leave the staging Basic Auth settings, `YINSTATOP_*` test and staging flags, the staging recipient allowlist, `NEON_BETA_BRANCH_ID`, and the direct migration URL out of the Vercel import. Leave `NEXT_PUBLIC_API_URL` unset for same-origin requests. Use Vercel Deployment Protection for the initial human QA preview. The canonical host chosen for Meta must allow Meta to reach the exact callback URLs before OAuth and webhook testing.

On the final beta hostname, coordinate the Meta callback changes separately from the existing staging app. Register the exact login redirect and confirm the following public URLs on the intended beta host before inviting external Creators:

- `https://<beta-host>/api/auth/instagram/callback`
- `https://<beta-host>/api/instagram/webhook`
- `https://<beta-host>/api/instagram/deauthorize`
- `https://<beta-host>/api/instagram/data-deletion`
- `https://<beta-host>/privacy`
- `https://<beta-host>/data-deletion`

Check the verified Resend sender, password and OTP login, Creator and Brand signup, canonical HTTPS redirects, and hosted callbacks during the protected beta smoke test. Independent Meta OAuth also depends on the app's access and review status. No hosted OAuth, email delivery, or Vercel deployment was performed as part of this update.
