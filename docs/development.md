# Local development

This guide describes a reproducible local environment for the web application,
API, and PostgreSQL database.

## Prerequisites

- Node.js 24
- npm with the repository lockfile
- Docker Desktop or Docker Engine with Compose
- Google Chrome for Playwright tests

Run commands from the repository root unless a command says otherwise.

## Initial setup

1. Install dependencies from the lockfile.

   ```sh
   npm ci
   ```

2. Create the local environment file.

   macOS or Linux:

   ```sh
   cp .env.example .env
   ```

   PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Start PostgreSQL 17.

   ```sh
   docker compose up -d
   ```

4. Apply migrations and seed the maintained base content.

   ```sh
   npm run db:migrate
   npm run db:seed
   ```

5. Start the API and frontend.

   ```sh
   npm run dev:all
   ```

6. Verify the services.

   - Website: http://localhost:5173
   - Administration login: http://localhost:5173/admin/login
   - API liveness: http://localhost:3001/health/live
   - API readiness: http://localhost:3001/health/ready

The frontend uses same-origin `/api` requests during local development. Vite
forwards them to `API_PROXY_TARGET`, which defaults to
`http://localhost:3001`.

## Database data sets

`npm run db:seed` is the normal seed command. It is idempotent and inserts the
checked-in content from `apps/api/src/db/seed-content.json`. It does not create
fictional members, users, inquiries, or provider records.

`npm run db:demo` is optional and strictly local. It adds fictional records for
testing the administration workspace and refuses remote or production
databases. Never use demo data for staging or production.

Before any database write, verify both the variable and the host being used:

- `db:migrate` uses `DIRECT_DATABASE_URL`, then falls back to `DATABASE_URL`.
- `db:seed`, `db:demo`, and `admin:invite` use `DATABASE_URL`.
- automated database tests use `TEST_DATABASE_URL` and create isolated
  `kcf_test_*` databases.

## Administrator sign-in

There is no password login or development authentication bypass. Administration
uses Google OAuth and a live invitation.

`/admin/login` is the canonical unauthenticated route. Visiting a registered
protected route such as `/admin/content?section=teams` sends the visitor to
login with a URL-encoded `returnTo` value. After sign-in, the browser returns to
that same valid route; external, public, login, and unknown return values are
discarded in favor of `/admin/dashboard`.

1. Create a Google Web OAuth client.
2. Add `http://localhost:3001/api/v1/auth/callback/google` as an authorized
   redirect URI.
3. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`.
4. Keep `BETTER_AUTH_URL=http://localhost:3001`,
   `ADMIN_APP_URL=http://localhost:5173/admin`, and localhost origins aligned.
5. Create an invitation:

   ```sh
   npm run admin:invite -- your-google-email@example.com
   ```

6. Sign in before the invitation expires. Invitations are valid for seven days.

The account is created at the first successful invited sign-in. Invitation
emails require Gmail credentials and active outbox processing; the invitation
record itself remains authoritative.

## Provider integrations

Provider credentials are optional for ordinary layout and content development:

- Cloudinary is required for real signed media uploads.
- Gmail is required for invitation and inquiry email delivery.
- Turnstile test keys in `.env.example` are for local use only.
- Finnhub is optional; missing market providers must degrade safely.

Use separate Google OAuth clients for administrator login and Gmail sending.
The Gmail client should request only the `gmail.send` scope with offline access.
See [configuration](configuration.md) for variable ownership.

## Development workflows

### Frontend only

```sh
npm run dev
```

Public API calls will fail unless the API is available at `API_PROXY_TARGET`.
The checked-in published snapshot still supports outage-safe public rendering.

### API only

```sh
npm run server
```

This runs the Node adapter from `apps/api/src/index.ts` and loads the repository
`.env` file.

### Local Workers runtime

```sh
npm run dev:worker -w @kcf/api
```

Wrangler uses the `localConnectionString` in `apps/api/wrangler.jsonc`. Run
migrations separately; the Worker never applies schema migrations.

### Schema changes

1. Change `apps/api/src/db/schema.ts`.
2. Generate a migration with `npm run db:generate`.
3. Review the generated SQL and metadata under `apps/api/db/migrations/`.
4. Apply it locally with `npm run db:migrate`.
5. Update seed logic, contracts, tests, and documentation as required.

Never edit an already-deployed migration to change history. Add a forward
migration instead.

## Troubleshooting

### Database connection refused

Confirm the container is healthy:

```sh
docker compose ps
```

Then rerun migrations and the seed. The default database binds only to
`127.0.0.1:5432`.

### OAuth redirects or cookies fail

Use either `localhost` consistently or `127.0.0.1` consistently. Confirm the
browser origin is listed in `ALLOWED_ORIGINS` and the callback exactly matches
the Google OAuth client.

### Browser tests cannot find Chrome

```sh
npx playwright install chrome
```

### Public content looks stale

Restart Vite after a build or seed operation that regenerated
`.cache/published-seed.json`. Do not run the build and Playwright suites
concurrently because both use the generated content snapshot.

### Worker runtime test fails on Windows

Run the committed `npm run test:worker-runtime` script rather than spawning
`npx.cmd` directly. The script invokes Wrangler through Node to avoid Windows
process-spawn incompatibilities.
