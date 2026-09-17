# Deployment and provider setup

No cloud resources are provisioned by this branch. Local/staging/production must have separate databases, OAuth clients, Turnstile keys, Cloudinary environments, email keys, deploy hooks and secrets. Never copy real inquiry data into previews.

## Provider choices

- PostgreSQL 17 locally; Neon PostgreSQL in production. Set DATABASE_URL to the pooled connection and DIRECT_DATABASE_URL to the direct connection for migrations; retain the provider's TLS parameters. No database dialect change is needed. [Neon connection pooling](https://neon.com/docs/connect/connection-pooling)
- Render Node web service for Express and its outbox worker. Use paid always-on compute in production; free services sleep after inactivity and are for staging only. [Render limitations](https://render.com/docs/free)
- Cloudinary is the implemented media backend: signed browser uploads, server-verified metadata, CDN delivery and transformation support. [Cloudinary uploads](https://cloudinary.com/documentation/upload_images)
- Resend is the transactional email backend. Verify your sender domain, create an API key, and set EMAIL_FROM. [Resend Node guide](https://resend.com/docs/send-with-nodejs)
- Cloudflare Pages serves the frontend. R2 remains a future alternative when S3 compatibility is desired; migration/transformations would need an adapter and are not implemented. [R2 architecture](https://developers.cloudflare.com/r2/how-r2-works/)

## API / Render

Use repository root as the service root. Build: `npm ci --include=dev && npm run build -w @kcf/api`. Pre-deploy: `npm run db:migrate`. Start: `npm start`. Health check: `/health/ready`. Do not run seed on every deploy; run it once against the new empty environment. The committed render.yaml is a blueprint, not a deployed service.

Set NODE_ENV=production and Node 24. Supply every server variable in .env.example, replacing local secrets with independently generated random values (at least 32 characters). Production rejects local security defaults and missing core provider settings. Set TRUST_PROXY_HOPS=1 only after confirming Render's proxy path; use 0 for direct local hosting. Do not blindly trust client-supplied forwarded headers.

Use a custom API host on the same parent site, e.g. api.kcfkiit.in with kcfkiit.in. Set BETTER_AUTH_URL=https://api.kcfkiit.in and ALLOWED_ORIGINS=https://kcfkiit.in (add www explicitly if used). Do not use unrelated pages.dev/onrender.com origins for authenticated production: SameSite=Lax intentionally requires same-site cookies. Give staging its own same-site pair.

Google OAuth web client: register the exact frontend origin and API callback `https://api.kcfkiit.in/api/v1/auth/callback/google`. Configure consent/testing users as required by your Google project. Better Auth is mounted before Express body parsing. [Express integration](https://better-auth.com/docs/integrations/express)

After migrating/seeding, run `npm run admin:invite -- owner@example.com` in a trusted environment connected to that database. This bootstraps only the first owner. Invite expires after seven days; subsequent access management is in /admin/admins. Disable a compromised administrator to revoke all their sessions. Rotate compromised OAuth/provider/session secrets separately.

## Cloudflare Pages

Repository root directory, Node 24, build `npm ci && npm run build`, output `dist`. Set:

- VITE_API_BASE_URL=https://api.kcfkiit.in
- PUBLIC_API_URL=https://api.kcfkiit.in
- VITE_TURNSTILE_SITE_KEY to the real public site key

Never put database/provider secrets in VITE_* variables. PUBLIC_API_URL is a server-side build variable, not a secret. The build fetches the published snapshot, rejects private answer/recipient data, and fails if the API is unavailable so the previous deployment stays served.

Create a Pages deploy hook for the selected release branch and place the secret hook URL only in the API's CLOUDFLARE_DEPLOY_HOOK. Every publish/unpublish/rollback queues that hook. The outbox records hook acceptance, not completion of the remote build; check Pages deployment status if metadata lags. Runtime text/member changes arrive through the API independently.

Initially deploy and seed the API before enabling PUBLIC_API_URL on Pages. The first API boot requires a configured hook URL but does not call it until publication. Avoid globally rewriting all requests to index.html. The supplied _redirects only rewrites /admin and /admin/*; generated public route HTML and 404.html retain correct public 404 behavior.

## Media, email and abuse controls

Use a Cloudinary environment restricted to public website images. Configure credentials server-side. Signed uploads use unique immutable public IDs and allowed raster formats; completion checks the actual uploaded format/size. Configure a provider upload limit of 10 MB as additional quota protection. Uncompleted images expire through cleanup after one day; revision references prevent destructive deletion.

Set Resend credentials and a verified EMAIL_FROM. Edit connect-page notificationRecipients to real administrators before launch; seed content retains the existing official contact. Configure Turnstile allowed hostnames and both real keys; local test keys must never be used in staging/production. The production API validates the returned hostname.

The background worker runs with the API, processes five jobs per tick, retries with backoff and exposes failures under /admin/jobs. Missing local providers produce visible retryable failures, never false email-delivery confirmations. No external emails are sent merely by seeding.

The ticker retains the existing Finnhub/Yahoo adapters. Only FINNHUB_API_KEY is presently used; configured watchlists are limited to supported symbols. Stale quotes are marked. Review provider terms, display permissions and market calendars before public launch; this is not an investment-data SLA.

## Backups, maintenance and rollback

Use separate least-privilege runtime and migration credentials in production. Runtime needs CRUD on application/auth tables; migration identity needs schema rights. Set provider budgets/alerts and monitor ready health, failed jobs, database connections, storage and HTTP error rates. Do not log request bodies, cookies, OAuth tokens or raw visitor IPs; review hosting/CDN access logs separately.

Enable an appropriate Neon backup/recovery policy and test restore into an isolated database before launch. For portable backups use PostgreSQL 17 pg_dump custom-format through the DIRECT_DATABASE_URL (credentials supplied through a secret environment, not committed commands). Encrypt backups and apply an explicit retention policy including inquiry deletions. Back up Cloudinary assets separately; database backup contains references, not image bytes.

Restore into a new database and verify migrations/content/media pointers before switching runtime secrets. Do not restore over live data without a maintenance window and a current backup. Content rollback is performed through revision history. Application rollback selects a prior Render/Pages deployment; database migrations are forward-only, so verify compatibility before reverting code.

Run the credentialed checklist in testing.md before calling production acceptance complete. Live Google exchange, Cloudinary uploads, Resend deliveries and hosted redirects cannot be proven by local fixture tests alone.
