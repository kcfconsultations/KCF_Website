# Cloudflare Workers and Neon deployment

Production consists of two Cloudflare Workers deployed from this monorepo:

- `kcf-web` serves `apps/web/dist` on `kcfkiit.in`.
- `kcf-api` runs Hono, Better Auth, Hyperdrive access, integrations and cron
  handlers on `api.kcfkiit.in`.

The GitHub Actions workflow is the deployment authority. Pull requests and all
pushes run verification. A push to `main` deploys only affected applications;
when both change, API migration, deploy and smoke test complete before the web
build/deploy begins. Documentation and test-only edits do not deploy.

## Architecture

```mermaid
flowchart TB
  Repo[GitHub monorepo] --> CI[GitHub Actions verify and path filter]
  CI -->|API or shared changed| Migrate[Run Neon migrations]
  Migrate --> API[kcf-api Worker - api.kcfkiit.in]
  API --> HD[Cloudflare Hyperdrive]
  HD --> Neon[(Neon PostgreSQL)]
  API --> Gmail[Gmail API]
  API --> Cloudinary[Cloudinary]
  CI -->|Web or shared changed; API gate passed| Web[kcf-web Worker - kcfkiit.in]
  Web -->|HTTPS API requests| API
```

## Credentials and bindings

Create two Neon roles/URLs:

1. A restricted application role using the **direct, non-pooler** Neon runtime
   hostname. Supply it once when creating Hyperdrive. Do not expose it to the
   frontend or store it as a Worker variable.
2. A direct migration URL with schema privileges. Store it only in GitHub as
   `DIRECT_DATABASE_URL`.

Create Hyperdrive (the command argument may remain in shell history, so use a
secure terminal and rotate any accidentally exposed password):

```sh
npx wrangler hyperdrive create kcf-neon \
  --connection-string="postgresql://APP_ROLE:PASSWORD@DIRECT_NEON_HOST/DATABASE?sslmode=require" \
  --binding=HYPERDRIVE
```

Copy the returned configuration ID into `apps/api/wrangler.jsonc`, replacing
`REPLACE_WITH_HYPERDRIVE_CONFIGURATION_ID`. Hyperdrive, not `pg.Pool`, is the
cross-invocation pool.

GitHub production environment secrets:

```text
CLOUDFLARE_ACCOUNT_ID
CLOUDFLARE_API_TOKEN
DIRECT_DATABASE_URL
VITE_TURNSTILE_SITE_KEY
```

Optional GitHub production environment variables centralize deployed origins
without changing application code:

```text
PRODUCTION_WEB_ORIGIN=https://kcfkiit.in
PRODUCTION_API_ORIGIN=https://api.kcfkiit.in
```

The workflow uses these variables for published-content fetching, browser API
configuration, canonical/SEO output and deployment smoke tests. The values
above remain safe workflow defaults. Local development instead uses `.env`, an
empty `VITE_API_BASE_URL`, and `API_PROXY_TARGET` through Vite.

The Cloudflare token should be scoped to Workers scripts, Worker routes/custom
domains, and the account/zone required by these two Workers. Do not use a global
API key.

Set these secrets on `kcf-api` with `wrangler secret put` or `secret bulk`:

```text
BETTER_AUTH_SECRET
IP_HASH_PEPPER
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
CLOUDINARY_CLOUD_NAME
CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET
GMAIL_CLIENT_ID
GMAIL_CLIENT_SECRET
GMAIL_REFRESH_TOKEN
GMAIL_SENDER_EMAIL
INQUIRY_NOTIFICATION_EMAIL
TURNSTILE_SECRET_KEY
CLOUDFLARE_DEPLOY_HOOK
FINNHUB_API_KEY
```

Do not commit a bulk-secret file. `BETTER_AUTH_URL`, `ADMIN_APP_URL`,
`ALLOWED_ORIGINS`, runtime mode, and cron schedules are non-secret Wrangler
configuration. The frontend receives only `VITE_API_BASE_URL` and the public
Turnstile site key at build time.

## Domain and provider configuration

The Wrangler files attach `kcfkiit.in` and `api.kcfkiit.in` as Worker custom
domains. Remove conflicting DNS records before the first attachment. Configure
Google OAuth with:

```text
Origin:   https://kcfkiit.in
Callback: https://api.kcfkiit.in/api/v1/auth/callback/google
```

The two hosts share the same registrable domain, allowing the intended
SameSite=Lax authentication flow. Add `www` only if it is explicitly added to
the Worker route, allowed origins, Better Auth trusted origins, and OAuth setup.

Cloudinary remains direct signed browser upload plus server verification. Gmail
uses a separate OAuth client with only `gmail.send`; it must not reuse the Google
administrator-login client. `CLOUDFLARE_DEPLOY_HOOK` is the frontend build hook
queued by content publication.

## Outbox and scheduled work

An HTTP transaction writes business data and the outbox row atomically. After
commit, `waitUntil` attempts up to five jobs. The every-minute cron claims up to
25 pending/retryable jobs and recovers leases older than five minutes. The hourly
cron removes expired rate limits, old completed jobs and inquiries, and queues
abandoned media deletion.

`waitUntil` is acceleration only. PostgreSQL status, lease, attempts and retry
timestamps are the durable state. Owners can inspect and retry terminal failures
through the existing admin endpoints.

## Release and cutover

Before the first `main` deployment:

1. Provision Neon roles and Hyperdrive, replace the Wrangler placeholder, and
   configure all GitHub and Worker secrets.
2. Run migrations with the direct migration URL; seed only a new empty database.
3. Deploy `kcf-api`, then verify `/health/live`, `/health/ready`, Google callback,
   cookies, one Cloudinary upload/delete, Gmail delivery and cron/outbox recovery.
4. Build/deploy `kcf-web` with `PUBLIC_API_URL` and `VITE_API_BASE_URL` set to the
   API custom domain; verify real route HTML and `404.html`.
5. Keep the former Render service available during parity testing. Retire
   `render.yaml` and the service only after production smoke tests and rollback
   readiness are confirmed.

Application rollback selects a previous Worker version. Database migrations are
forward-only, so confirm schema compatibility before code rollback. Restore Neon
backups into an isolated database first; never restore over production without a
maintenance window and current backup.
