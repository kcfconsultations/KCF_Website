# Configuration reference

KCF configuration is split by runtime. Local Node development reads the root
`.env` file, the frontend reads public Vite variables at build time, Cloudflare
Workers receive bindings and secrets, and GitHub Actions owns deployment
credentials.

Never commit `.env`, provider credentials, database passwords, OAuth refresh
tokens, or bulk-secret files.

## Local environment

Copy `.env.example` to `.env`. The example contains safe localhost values and
official Turnstile test keys, not production credentials.

### API and database variables

| Variable              | Required locally               | Production ownership          | Purpose                                                           |
| --------------------- | ------------------------------ | ----------------------------- | ----------------------------------------------------------------- |
| `KCF_RUNTIME`         | No                             | Wrangler variable             | Selects `node` or `worker` runtime validation                     |
| `NODE_ENV`            | No                             | Wrangler variable             | Enables development, test, or production checks                   |
| `PORT`                | No                             | Node host only                | Local Node API port; defaults to `3001`                           |
| `DATABASE_URL`        | Yes for Node/database tools    | Local/legacy Node host secret | Node application, seed, demo, and invitation database URL         |
| `DIRECT_DATABASE_URL` | No when same as local database | GitHub production secret      | Direct, migration-capable PostgreSQL URL                          |
| `BETTER_AUTH_URL`     | Yes                            | Wrangler variable             | Public API/auth origin                                            |
| `BETTER_AUTH_SECRET`  | Yes                            | API Worker secret             | Session and authentication secret; minimum 32 characters          |
| `IP_HASH_PEPPER`      | Yes                            | API Worker secret             | Pepper for irreversible request-IP hashes                         |
| `ALLOWED_ORIGINS`     | Yes                            | Wrangler variable             | Comma-separated exact browser origins                             |
| `ADMIN_APP_URL`       | Yes                            | Wrangler variable             | Allowed frontend origin followed by `/admin`                      |
| `TRUST_PROXY_HOPS`    | No                             | Wrangler variable             | Trusted proxy depth for Node deployments; Worker target uses `0`  |
| `OWNER_EMAIL`         | No                             | Local operator input          | Default email for the invitation CLI when no argument is supplied |
| `TEST_DATABASE_URL`   | Required for database tests    | CI job variable               | Server with permission to create isolated test databases          |

`ADMIN_APP_URL` must have no credentials, query, or fragment; its origin must
also appear in `ALLOWED_ORIGINS`.

### Authentication and anti-abuse

| Variable                  | Production requirement      | Purpose                                  |
| ------------------------- | --------------------------- | ---------------------------------------- |
| `GOOGLE_CLIENT_ID`        | Required                    | Administrator Google OAuth client ID     |
| `GOOGLE_CLIENT_SECRET`    | Required secret             | Administrator Google OAuth client secret |
| `TURNSTILE_SECRET_KEY`    | Required secret             | Server-side Turnstile verification       |
| `VITE_TURNSTILE_SITE_KEY` | Required public build value | Browser Turnstile widget key             |

The test keys in `.env.example` must never be used in production. Production
validation rejects them.

### Media and email

| Variable                     | Production requirement | Purpose                                        |
| ---------------------------- | ---------------------- | ---------------------------------------------- |
| `CLOUDINARY_CLOUD_NAME`      | Required               | Cloudinary account name                        |
| `CLOUDINARY_API_KEY`         | Required secret        | Signed upload identifier                       |
| `CLOUDINARY_API_SECRET`      | Required secret        | Upload and metadata verification secret        |
| `GMAIL_CLIENT_ID`            | Required               | Dedicated Gmail sender OAuth client            |
| `GMAIL_CLIENT_SECRET`        | Required secret        | Gmail sender OAuth secret                      |
| `GMAIL_REFRESH_TOKEN`        | Required secret        | Offline `gmail.send` authorization             |
| `GMAIL_SENDER_EMAIL`         | Required               | Mailbox authorized by the refresh token        |
| `INQUIRY_NOTIFICATION_EMAIL` | Optional               | Overrides published Connect-page recipients    |
| `CLOUDFLARE_DEPLOY_HOOK`     | Required in production | Frontend rebuild hook queued after publication |

Do not reuse the administrator-login OAuth client for Gmail sending.

### Frontend and build variables

| Variable            | Visibility            | Purpose                                                   |
| ------------------- | --------------------- | --------------------------------------------------------- |
| `API_PROXY_TARGET`  | Local tooling         | Vite `/api` proxy target                                  |
| `VITE_API_BASE_URL` | Public browser bundle | API origin; empty locally for same-origin proxying        |
| `PUBLIC_API_URL`    | Build process         | Source API for the generated public snapshot              |
| `PUBLIC_SITE_URL`   | Build process         | Canonical site origin used by SEO/static route generation |

Only variables prefixed with `VITE_` are exposed to browser code. Never add
secrets with that prefix.

### Optional market data

| Variable          | Required | Purpose                              |
| ----------------- | -------- | ------------------------------------ |
| `FINNHUB_API_KEY` | No       | U.S. market-data provider credential |

Provider absence or failure must produce stale/unavailable disclosures rather
than fabricated prices.

## Cloudflare Worker bindings

`apps/api/wrangler.jsonc` defines:

- the `HYPERDRIVE` binding;
- production origins and runtime variables;
- the `api.kcfkiit.in` custom domain;
- every-minute outbox processing and hourly retention crons.

The Hyperdrive configuration ID is not a password, but it must identify the
intended Cloudflare account and Neon database. The database password remains in
Cloudflare's Hyperdrive configuration, not in source code or Worker variables.

`apps/web/wrangler.jsonc` defines the static asset directory and
`kcfkiit.in` custom domain. Frontend build variables are injected before
Wrangler uploads `apps/web/dist`.

## GitHub Actions

The `production` environment uses these secrets:

| Secret                    | Consumer                   |
| ------------------------- | -------------------------- |
| `CLOUDFLARE_ACCOUNT_ID`   | Wrangler deployment action |
| `CLOUDFLARE_API_TOKEN`    | Wrangler deployment action |
| `DIRECT_DATABASE_URL`     | Production migration step  |
| `VITE_TURNSTILE_SITE_KEY` | Frontend production build  |

Recommended environment variables:

| Variable                | Default                  |
| ----------------------- | ------------------------ |
| `PRODUCTION_WEB_ORIGIN` | `https://kcfkiit.in`     |
| `PRODUCTION_API_ORIGIN` | `https://api.kcfkiit.in` |

API runtime secrets are stored on the `kcf-api` Worker, not as frontend build
variables and not in the repository.

## Production validation

`apps/api/src/config/env.ts` rejects production startup when:

- required providers are not configured;
- authentication or IP-hash secrets still use local defaults;
- the Turnstile test secret is present;
- origins are not HTTPS;
- `ADMIN_APP_URL` is not an allowed origin ending in `/admin`; or
- a production Node runtime uses the local database default.

Configuration validation reduces mistakes but does not replace provider smoke
tests. Follow [deployment](deployment.md) and [operations](operations.md) for
external verification.
