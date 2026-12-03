# Development and operations memory

Reviewed 2026-11-13. Paths and commands are repository-relative. Current package
scripts, workflow YAML and configuration schemas take precedence over this summary.

## Setup and configuration

Node 24, npm workspaces and PostgreSQL 17 are the documented baseline. Use npm ci,
copy .env.example only when a local .env does not already exist, start Compose,
then run db:migrate, db:seed and dev:all after verifying the target database.
Development URLs: Vite :5173, Node API :3001, /admin/login and /tasks/login.
Vite proxies /api via API_PROXY_TARGET. Sources: README.md,
docs/development.md, compose.yaml, apps/web/vite.config.js, package.json.

The local Node adapter has no periodic outbox processor or Worker waitUntil hook.
Queued local email/deployment jobs therefore do not establish delivery. Exercise
scheduled processing through the Worker runtime or explicit test harness when
that is the behavior being tested; do not add a permanent Node timer.

| Boundary | Configuration owner |
| --- | --- |
| Local Node API | Root .env; apps/api/src/config/env.ts validates configuration |
| Browser build | VITE_API_BASE_URL and VITE_TURNSTILE_SITE_KEY are public; never prefix secrets VITE_ |
| Snapshot/static SEO | PUBLIC_API_URL and PUBLIC_SITE_URL; prepare-content.mjs writes .cache/published-seed.json |
| Worker database | HYPERDRIVE.connectionString; invocation-scoped pg client |
| Migrations | DIRECT_DATABASE_URL then DATABASE_URL; apps/api/scripts/migrate.ts |
| Seed/demo/invite CLI | DATABASE_URL; db:demo is localhost-only; invite writes access records and may queue mail |
| Integration tests | TEST_DATABASE_URL; creates/drops generated kcf_test_* databases |
| Production runtime secrets | API Worker secrets; see docs/configuration.md, not browser build variables |
| Deployment credentials | GitHub production environment; see .github/workflows/ci.yml |

Production validation requires configured authentication, Turnstile, media, Gmail,
deploy hook and appropriate HTTPS origins. Finnhub and notification override are
optional. No local .env values belong in documentation or memory.

## Choose checks by affected boundary

| Work | Relevant commands / evidence |
| --- | --- |
| This memory skill | source-index.mjs --check, skill frontmatter validation, local Markdown link checks; test the helper's drift behavior |
| Source/types | npm run lint; npm run typecheck |
| Pure frontend/contract behavior | node --import tsx --test tests/*.test.js (includes DOM, routing, content, geometry and SEO checks) |
| API transport with injected dependencies | tests/backend-http.test.ts, backend-tasks-http.test.ts; inspect fixture setup before choosing a subset |
| DB/domain flows | npm test includes backend*.test.ts against isolated PostgreSQL databases; require a safe reachable test server |
| API Workers compatibility | npm run test:worker-runtime |
| Browser workflows | npm run test:e2e; Chrome, one worker, Vite :5175, test API :3011; suites manage their API/database fixtures |
| Built output | npm run build; npm run test:build; npm run test:web-worker-runtime |
| Worker bundle | npm run build:workers (build plus API Wrangler dry run) |

For a release-bound PR follow CONTRIBUTING.md and docs/testing.md; CI additionally
checks the web Workers runtime. Run browser tests and builds sequentially because
both share .cache/published-seed.json. Run npm audit when dependencies change.
Do not add runtime/application tests merely to assert memory prose.

## Deployment requirements

The committed topology targets kcf-website at kcfkiit.in and kcf-api at
api.kcfkiit.in. These are configured targets, not evidence that a release is live.
The API uses Hyperdrive to Neon with query caching disabled
(`--caching-disabled=true`); migrations run outside Workers.

.github/workflows/ci.yml always verifies PRs, supported pushes and manual
workflow_dispatch. Production deployment requires a push to main and relevant
path changes. Shared contracts/manifests can trigger both deployments. API
migration/deploy/readiness/release-SHA checks gate the web deployment. Web release
verification checks a commit-specific marker and direct noindex admin shells.
Manual dispatch verifies only. Docs/test-only changes do not trigger deployment.

npm run deploy:preview builds and deploys kcf-website-preview on workers.dev; it is
an external mutation and defaults to the production API origin. A preview web
Worker does not imply an isolated backend. Sources: apps/web/scripts/deploy-preview.mjs,
both wrangler.jsonc files, docs/deployment.md, docs/continuous-integration.md.

## Durable jobs and recovery

- Successful Worker mutations attempt five jobs via waitUntil; minute cron
  processes up to 25, hourly cron performs cleanup.
- Job claiming uses FOR UPDATE SKIP LOCKED and recovers stale five-minute leases.
  Eight attempts or permanent mail failures terminate retries; exponential
  backoff is capped at an hour before applying a larger provider Retry-After.
- Inquiry retention is 12 months; completed jobs 30 days; pending abandoned media
  one day; expired rate limits are purged. See jobs.repository.ts for exact SQL.
- Invitation mail rechecks active invitation state; task mail rechecks current
  assignment state. Gmail acceptance followed by a crash can still cause duplicate
  delivery: there is no exactly-once provider guarantee.
- Check readiness, release SHA, job state and provider evidence separately.
  Fix provider/configuration causes before retrying jobs. Restore databases into
  an isolated target; migrations remain forward-only.

Source references: docs/operations.md, root SECURITY.md, apps/api/src/worker.ts
and apps/api/src/modules/jobs/. Consult SECURITY.md for reporting/redaction rules.

## Event Recruitment & Operations Dashboard UI Conventions

- Staff authentication for the event console lives at `/event/dashboard/login` (`apps/web/src/features/event/pages/EventDashboardLoginPage.jsx`, pre-rendered via `event.manifest.js`) and returns directly to `/event/dashboard` rather than routing through `/tasks/login`.
- Active dashboard tab is synced with the URL hash (`#registrations`, `#attendance`, `#proctor`, `#nominations`) so page reloads preserve the current tab.
- Dropdowns across `RegistrationForm.jsx`, `RegistrationsTab.jsx`, `NominationsTab.jsx`, and `ProctorTerminalTab.jsx` use the shared matte-dark `EventSelect.jsx` (`38px` height, matching `.ev-field-input`), and `.kcf-event` sets `color-scheme: dark` with `:is(:autofill, :-webkit-autofill)` dark overrides.
- Dashboard search bars (`RegistrationsTab.jsx`, `AttendanceTab.jsx`, `ProctorTerminalTab.jsx`, `NominationsTab.jsx`) use `"Search name, roll no., email..."` (never advertise searching by operative code in the placeholder).
- Refresh buttons in dashboard tabs rotate their `RefreshCw` icon 360° over `750ms` (`cubic-bezier(0.22, 1, 0.36, 1)`) on click.
- `AttendanceTab.jsx` displays a live `"registered"` pending check-in table (`Pending Check-In: {count}` inline) with active search and no filter dropdowns or manual lookup bar. `QrScannerModal.jsx` uses `camera=(self)` in `Permissions-Policy` (from `generate-static-routes.mjs`) with environment-camera fallback and retry.
- `ProctorTerminalTab.jsx` / `ProctorRubricForm.jsx` start with empty required `Proctored by *`, 1 unnamed criterion, numeric text inputs without leading-zero stickiness, silent pruning of unnamed criteria, and a minimalist send-report confirmation modal that smoothly closes the board on submit.
- `NominationsTab.jsx` splits candidates into two side-by-side lists (`Evaluated` ↔ `Nominated` via arrow buttons), opens `StudentDossierModal` on row click, and restricts `MassInvitePanel.jsx` (and registration delete) to the singleton `office` role with typed confirmation (`INVITE` / `DELETE`).
- Dashboard exports use `GET /api/v1/events/:slug/export/:stage.xlsx` (`apps/api/src/shared/xlsx.ts`), generating a two-sheet OOXML workbook (`Registered & Queue` and `Evaluated & Selected` with dynamic criterion columns).
