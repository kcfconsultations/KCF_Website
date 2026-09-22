# Deployment and provider setup

No cloud resources are provisioned by this branch. Local/staging/production must have separate databases, OAuth clients, Turnstile keys, Cloudinary environments, email keys, deploy hooks and secrets. Never copy real inquiry data into previews.

## Provider choices

- PostgreSQL 17 locally; Neon PostgreSQL in production. Set DATABASE_URL to the pooled connection and DIRECT_DATABASE_URL to the direct connection for migrations; retain the provider's TLS parameters. No database dialect change is needed. [Neon connection pooling](https://neon.com/docs/connect/connection-pooling)
- Render Node web service for Express and its outbox worker. Use paid always-on compute in production; free services sleep after inactivity and are for staging only. [Render limitations](https://render.com/docs/free)
- Cloudinary is the implemented media backend: signed browser uploads, server-verified metadata, CDN delivery and transformation support. [Cloudinary uploads](https://cloudinary.com/documentation/upload_images)
- Gmail API sends transactional email using a dedicated sender account and OAuth refresh token. It requires only the gmail.send scope; it does not read mail. [Gmail sending guide](https://developers.google.com/workspace/gmail/api/guides/sending)
- Cloudflare Pages serves the frontend. R2 remains a future alternative when S3 compatibility is desired; migration/transformations would need an adapter and are not implemented. [R2 architecture](https://developers.cloudflare.com/r2/how-r2-works/)

## API / Render

Content lifecycle and attribution require migration `0004_content_lifecycle_attribution`. Run `npm run db:migrate` locally before starting the updated API; Render's existing pre-deploy migration command applies it on deployment. It adds archive/deletion metadata and author/publisher email snapshots while retaining existing revision payloads. Older publications record their known publisher but may lack a recoverable original writer.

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

Set Gmail credentials as described below. GMAIL_SENDER_EMAIL controls the sender; INQUIRY_NOTIFICATION_EMAIL independently overrides the inquiry notification inbox. If the override is blank, published connect-page notificationRecipients are used (seed content retains kcf.consultations@gmail.com). The override affects only administrator inquiry notifications: invitations still go to invitees and acknowledgments go to visitors. Sender and recipient can be the same mailbox. Configure Turnstile allowed hostnames and both real keys; local test keys must never be used in staging/production. The production API validates the returned hostname.

The background worker runs with the API, processes five jobs per tick, retries with backoff and exposes failures under /admin/jobs. Missing local providers produce visible retryable failures, never false email-delivery confirmations. No external emails are sent merely by seeding.

The ticker retains the existing Finnhub/Yahoo adapters. Only FINNHUB_API_KEY is presently used; configured watchlists are limited to supported symbols. Stale quotes are marked. Review provider terms, display permissions and market calendars before public launch; this is not an investment-data SLA.

## Gmail sender setup

Keep GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET for Better Auth administrator login. Gmail uses separate credentials; do not request Gmail permissions from administrators signing in.

1. Enable Gmail API in the sender's Google Cloud project. Configure OAuth consent with only `https://www.googleapis.com/auth/gmail.send` and add the sending Google account as a test user while developing.
2. Create a Web application OAuth client for mail. For the one-time OAuth Playground method, leave JavaScript origins empty and add exactly `https://developers.google.com/oauthplayground` as an authorized redirect URI.
3. In [OAuth Playground](https://developers.google.com/oauthplayground/), open settings, enable **Use your own OAuth credentials**, enter the mail client ID/secret, and select **Server-side**, **Offline**, and **Consent Screen**. Authorize only the gmail.send scope while signed in as the intended sender, then exchange the authorization code for tokens. Save the refresh token securely; the short-lived access token is refreshed automatically by the API.
4. Add the following to the untracked local `.env` and to the Render API service's environment (never VITE_* or committed files):

   ```dotenv
   GMAIL_CLIENT_ID=<mail OAuth client ID>
   GMAIL_CLIENT_SECRET=<mail OAuth client secret>
   GMAIL_REFRESH_TOKEN=<sender refresh token>
   GMAIL_SENDER_EMAIL=<authorized Gmail address>
   INQUIRY_NOTIFICATION_EMAIL=<inquiry notification inbox, or blank for CMS recipients>
   ADMIN_APP_URL=https://kcfkiit.in/admin
   ```

   Locally use `ADMIN_APP_URL=http://localhost:5173/admin`. Its origin must be present in ALLOWED_ORIGINS. Use the authenticated Gmail address as sender, or an already verified Gmail Send mail as alias. The application does not create aliases. For development/testing, set INQUIRY_NOTIFICATION_EMAIL to your test inbox; set the desired production inbox separately in Render or leave it blank for published CMS recipients. Restart the API after changing it; pending jobs use the configured inbox when processed.
5. An External OAuth app in Testing normally issues Gmail refresh tokens that expire after seven days. Before launch move the mail app to In production and address Google's applicable sensitive-scope verification requirements. Obtain a fresh production refresh token. Tokens can still be revoked or expire; reauthorize and replace the Render secret if the jobs screen reports authorization failure. [Google token rules](https://developers.google.com/identity/protocols/oauth2#expiration)
6. Deploy/restart the API after changing environment values. The worker polls every five seconds, processing up to five jobs per tick. Existing pending inquiry jobs will use Gmail once configured; inspect the queue before enabling production delivery and retry appropriate failed jobs through Admin → Jobs.
7. Send an invitation to a controlled test Google account, then submit a real Connect request. Check the invite, owner notification, visitor acknowledgment, correct Reply-To, admin links, and job status. Automated tests never send real mail.

The old RESEND_API_KEY and EMAIL_FROM variables are unused and can be removed. No database migration is required for the provider switch or invitation jobs. Gmail sending limits apply; this is a low-volume transactional integration. A stable MIME Message-ID does not guarantee deduplication: a timeout after Gmail accepts a send can result in a duplicate when retried. Review the sender's Sent folder and bounce messages when investigating delivery.

## Backups, maintenance and rollback

Use separate least-privilege runtime and migration credentials in production. Runtime needs CRUD on application/auth tables; migration identity needs schema rights. Set provider budgets/alerts and monitor ready health, failed jobs, database connections, storage and HTTP error rates. Do not log request bodies, cookies, OAuth tokens or raw visitor IPs; review hosting/CDN access logs separately.

Enable an appropriate Neon backup/recovery policy and test restore into an isolated database before launch. For portable backups use PostgreSQL 17 pg_dump custom-format through the DIRECT_DATABASE_URL (credentials supplied through a secret environment, not committed commands). Encrypt backups and apply an explicit retention policy including inquiry deletions. Back up Cloudinary assets separately; database backup contains references, not image bytes.

Restore into a new database and verify migrations/content/media pointers before switching runtime secrets. Do not restore over live data without a maintenance window and a current backup. Content rollback is performed through revision history. Application rollback selects a prior Render/Pages deployment; database migrations are forward-only, so verify compatibility before reverting code.

Run the credentialed checklist in testing.md before calling production acceptance complete. Live Google exchange, Cloudinary uploads, Gmail deliveries and hosted redirects cannot be proven by local fixture tests alone.
