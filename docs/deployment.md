# Deployment

The production target is a two-Worker Cloudflare deployment backed by Neon
PostgreSQL:

- `kcf-website` serves the built web assets on `kcfkiit.in` and the active event
  subdomain `recruitment.kcfkiit.in`.
- `kcf-api` runs the Hono API and scheduled handlers on `api.kcfkiit.in`.

GitHub Actions is the normal release path. Manual Wrangler deployment is an
operational fallback, not a separate release process.

## Deployment responsibilities

| System                          | Owns                                                                                   |
| ------------------------------- | -------------------------------------------------------------------------------------- |
| GitHub `production` environment | Cloudflare deployment credentials, direct migration URL, and public Turnstile site key |
| Cloudflare `kcf-api` Worker     | Runtime application secrets and Hyperdrive binding                                     |
| Cloudflare `kcf-website` Worker | Built static assets and the public custom domain                                       |
| Neon                            | PostgreSQL database, roles, backups, and direct migration access                       |
| Google Cloud                    | Administrator OAuth client and separate Gmail sender OAuth client                      |
| Cloudinary                      | Public website media                                                                   |
| Turnstile                       | Production widget and hostname allowlist                                               |

See [configuration](configuration.md) for the complete variable reference.

## Prerequisites

Before the first release, confirm:

1. `kcfkiit.in` is an active Cloudflare zone in the deployment account.
2. the GitHub repository is connected to that Cloudflare account;
3. Neon contains the intended database, application role, and migration role;
4. the Hyperdrive binding points to the intended direct Neon origin;
5. Google OAuth, Gmail, Cloudinary, and Turnstile are configured;
6. GitHub Actions is allowed to use every action in the workflow; and
7. production secrets have been stored in the correct system.

Do not infer any of these from a successful local build or Wrangler dry run.

## Cloudflare API token

Use a scoped API token, never the global API key. The deployment workflow needs
the equivalent of:

- Account: Workers Scripts write;
- Account: Account Settings read, as required by Wrangler; and
- Zone `kcfkiit.in`: Workers Routes write.

Limit account and zone resources to the deployment account and `kcfkiit.in`
where Cloudflare permits it. KV, DNS edit, billing, and unrelated zone
permissions are not required by the current workflow.

For a user-owned token, Wrangler account discovery may also require User Details
read and Memberships read. Because the workflow supplies
`CLOUDFLARE_ACCOUNT_ID`, begin with least privilege and add those read-only user
permissions only if Wrangler reports a membership or account-discovery error.

Store the token and account ID as GitHub `production` environment secrets:

```text
CLOUDFLARE_API_TOKEN
CLOUDFLARE_ACCOUNT_ID
```

## Neon and Hyperdrive

Use two database access paths:

1. Hyperdrive connects the API Worker to a restricted application role using a
   direct, non-pooler Neon hostname.
2. GitHub Actions uses a direct migration-capable URL through
   `DIRECT_DATABASE_URL`.

Do not place a Neon pooler in front of Hyperdrive. Hyperdrive already manages
connections across Worker invocations.

Example provisioning command:

```sh
npx wrangler hyperdrive create kcf-neon \
  --connection-string="postgresql://APP_ROLE:PASSWORD@DIRECT_NEON_HOST/DATABASE?sslmode=require" \
  --binding=HYPERDRIVE \
  --caching-disabled=true
```

Keep Hyperdrive query caching disabled (`--caching-disabled=true`). Cloudflare
enables a 60-second SQL query cache by default, which serves stale versions to
CMS reads after publish/save mutations (causing `409` optimistic-locking
conflicts and stale admin/session reads). If an existing Hyperdrive
configuration has caching enabled, disable it via:

```sh
npx wrangler hyperdrive update <HYPERDRIVE_ID> --caching-disabled=true
```

The connection string can remain in terminal history. Use a secure terminal and
rotate credentials if it is exposed.

`apps/api/wrangler.jsonc` already contains a concrete `HYPERDRIVE`
configuration ID. Before deploying, verify that ID belongs to the intended
Cloudflare account and database. Keep the local connection string localhost-only.

Store the migration URL as a GitHub `production` environment secret:

```text
DIRECT_DATABASE_URL
```

Migrations run outside the Worker. Never invoke them from an HTTP or scheduled
handler.

## API Worker secrets

Store these directly on `kcf-api`:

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

`INQUIRY_NOTIFICATION_EMAIL` and `FINNHUB_API_KEY` are optional. The other
provider values are required by production validation.

Set one secret at a time without writing it to source:

```sh
npx wrangler secret put BETTER_AUTH_SECRET --config apps/api/wrangler.jsonc
```

Repeat for each secret. If using `wrangler secret bulk`, create the input file
outside the repository or delete it securely after use; never commit it.

Non-secret runtime values such as `BETTER_AUTH_URL`, `ADMIN_APP_URL`,
`ALLOWED_ORIGINS`, and cron schedules are committed in
`apps/api/wrangler.jsonc`.

## GitHub Actions settings

Create a GitHub environment named `production` with:

```text
CLOUDFLARE_ACCOUNT_ID
CLOUDFLARE_API_TOKEN
DIRECT_DATABASE_URL
VITE_TURNSTILE_SITE_KEY
```

Optional environment variables:

```text
PRODUCTION_WEB_ORIGIN=https://kcfkiit.in
PRODUCTION_API_ORIGIN=https://api.kcfkiit.in
```

If the repository restricts third-party actions, allow the actions referenced in
`.github/workflows/ci.yml`:

- `actions/checkout`;
- `actions/setup-node`;
- `actions/upload-artifact`;
- `dorny/paths-filter`; and
- `cloudflare/wrangler-action`.

Pinning and allowlist policy must be reviewed together when action versions
change.

## Provider configuration

### Google administrator sign-in

Use a Google Web OAuth client with:

```text
Authorized origin:       https://kcfkiit.in
Authorized redirect URI: https://api.kcfkiit.in/api/v1/auth/callback/google
```

Do not add `www` unless it is also added to Worker routes, allowed origins,
Better Auth configuration, and the OAuth client.

### Gmail sender

Create a separate OAuth client for transactional email. Do not reuse the
administrator sign-in client.

1. enable the Gmail API in the sender project;
2. request only `https://www.googleapis.com/auth/gmail.send`;
3. authorize the intended sender mailbox with offline access;
4. store the client ID, client secret, refresh token, and exact sender email on
   the API Worker; and
5. send a controlled invitation and inquiry during the release smoke test.

An accepted API request proves only that the job was queued. Confirm delivery in
Admin → Background jobs and the Gmail Sent mailbox.

### Cloudinary

Configure the cloud name, API key, and API secret. The browser receives signed
upload parameters, while the API independently verifies final provider metadata.
Test every allowed image format, oversize rejection, and deletion protection.

### Turnstile

Create a production widget for `kcfkiit.in` (and add `recruitment.kcfkiit.in` to
Allowed Hostnames while the event subdomain is active) and store:

- the public site key in GitHub as `VITE_TURNSTILE_SITE_KEY`; and
- the secret key on `kcf-api` as `TURNSTILE_SECRET_KEY`.

The visible “testing only” banner belongs to Cloudflare's test keys (`1x0000...`
in local `.env`). Always release production web builds via GitHub Actions (or
pass the real production `VITE_TURNSTILE_SITE_KEY` explicitly) so local test
keys are never bundled into production.

### Frontend deployment hook

Configure `CLOUDFLARE_DEPLOY_HOOK` so content publication can queue a frontend
rebuild for updated static metadata. Runtime public content does not wait for
that rebuild, but search-engine HTML does.

## Domain attachment

The Wrangler files declare both names as custom domains. Remove conflicting DNS
records before first attachment:

```text
kcfkiit.in
recruitment.kcfkiit.in
api.kcfkiit.in
```

A subdomain does not require purchasing another domain. It is created under the
existing Cloudflare zone.

## Release pipeline

The workflow in `.github/workflows/ci.yml`:

1. detects API/shared and web/shared changes;
2. runs the complete verification job;
3. on a push to `main`, migrates and deploys the API when required;
4. smoke-tests API readiness;
5. builds the frontend with production origins and the Turnstile site key;
6. deploys the web Worker when required; and
7. verifies that both production origins serve the exact Git commit deployed by
   the workflow, then confirms `/admin`, `/admin/login`, and every registered
   admin route serve the administration shell without redirecting.

When both areas change, the web deployment waits for the API deployment gate.
Documentation-only and test-only changes verify without deploying either Worker.

`workflow_dispatch` starts verification, but the current deployment jobs require
a push to `main`. A manually dispatched workflow therefore does not publish
production.

## First release

Use this sequence:

1. Complete local verification from [testing](testing.md).
2. Confirm production database identity and take or verify a current Neon
   restore point.
3. Apply migrations using the direct migration URL.
4. Seed only if the target database is new and empty. Never run `db:demo`.
5. Deploy `kcf-api`.
6. Verify liveness, readiness, auth callback, cookies, CORS, one media lifecycle,
   Gmail delivery, and scheduled-job recovery.
7. Build and deploy `kcf-website` with the production API, site, and Turnstile
   values.
8. Verify canonical HTML, public content, `/admin/login` direct loading, the
   real 404, a protected `/admin/dashboard` OAuth return, inquiry submission,
   and the shared event setting.
9. Review Cloudflare logs and Admin → Background jobs before declaring the
   release complete.

Prefer merging to `main` after all settings are present so GitHub Actions records
the release.

## Preview Worker deployment

To deploy a staging or preview frontend build directly to Cloudflare Workers without touching the production custom domain:

```sh
npm run deploy:preview
```

This runs `apps/web/scripts/deploy-preview.mjs`, which:

1. Resolves the target API origin (`VITE_API_BASE_URL` or `PRODUCTION_API_ORIGIN`, defaulting to `https://api.kcfkiit.in`) and optional `VITE_TURNSTILE_SITE_KEY`.
2. Compiles and prepares the frontend assets via `npm run build:web`.
3. Deploys to Cloudflare using the `preview` environment defined in `apps/web/wrangler.jsonc` (`name: "kcf-website-preview"`, `workers_dev: true`).
4. Forwards any additional arguments to Wrangler (e.g., `npm run deploy:preview -- --dry-run`).

## Manual deployment fallback

Authenticate Wrangler and run migrations before deploying:

```sh
npm ci
npm run db:migrate
npm run deploy -w @kcf/api
```

Build the frontend with the production values in the shell environment:

```sh
npm run build:web
npm run deploy -w @kcf/web
```

Required build values are `PUBLIC_API_URL`, `PUBLIC_SITE_URL`,
`VITE_API_BASE_URL`, and `VITE_TURNSTILE_SITE_KEY`. Inspect the generated output
and run the same smoke tests as CI. Record any manual release in the repository's
release history.

## Rollback

Application rollback selects a previously known-good Cloudflare Worker version.
Database migrations are forward-only; verify schema compatibility before rolling
application code backward.

For database recovery:

1. restore the Neon backup into an isolated branch or database;
2. validate schema and application behavior against that restore;
3. plan a maintenance window and preserve the current production state; and
4. change production only after the restore has been reviewed.

Never overwrite the production database as the first recovery step.

## External references

- [Create a Cloudflare API token](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/)
- [Cloudflare API token permissions](https://developers.cloudflare.com/fundamentals/api/reference/permissions/)
- [Connect Hyperdrive to Neon](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/neon/)
- [Turnstile testing keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)
- [Cloudflare Wrangler GitHub Action](https://github.com/cloudflare/wrangler-action)
- [Manage repository Actions settings](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository)
