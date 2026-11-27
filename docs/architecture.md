# System architecture

KCF Consulting is a single repository with two deployable Cloudflare Worker
applications (`apps/web` and `apps/api`) and one shared cross-stack contract
package (`packages/contracts`). Business content is managed through the web
administration workspace, persisted in PostgreSQL, and served through the API to
the public site.

## System context

```mermaid
flowchart LR
  Visitor[Public visitor] --> Web[kcf-website Worker]
  Member[Invited member / coordinator] --> Web
  Admin[Invited administrator] --> Web
  Web --> API[kcf-api Worker]
  API --> Hyperdrive[Cloudflare Hyperdrive]
  Hyperdrive --> Neon[(Neon PostgreSQL)]
  API --> Google[Google OAuth]
  API --> Cloudinary[Cloudinary]
  API --> Gmail[Gmail API]
  API --> Turnstile[Cloudflare Turnstile]
  API --> Market[Market data providers]
  API --> Hook[Frontend deployment hook]
```

The browser never connects directly to PostgreSQL or trusted provider secrets.
All authorization and provider verification occur in the API.

## Repository boundaries

| Path                 | Responsibility                                                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `apps/web`           | React/Vite public website, administration workspace, task workspace, static route generator, and Web Worker test     |
| `apps/api`           | Hono HTTP API, Drizzle schema/sessions (`src/db`), SQL migrations (`db/migrations`), CLI scripts, and scheduled work |
| `packages/contracts` | Domain-modularized Zod schemas, `HttpError`, and shared cross-stack types (`@kcf/contracts`)                         |
| `tests`              | Unit, DOM, HTTP, PostgreSQL integration, static build, and Playwright browser tests                                  |
| `docs`               | Architecture, API, operations, testing, CI, and deployment documentation                                             |
| `compose.yaml`       | Local PostgreSQL 17 Compose service                                                                                  |
| `.github/workflows`  | Verification and production deployment automation                                                                    |

Business capabilities use feature cohesion: authentication, content, dashboard,
health, inquiries, media, administrators, audit, jobs, simulators, tasks, and
ticker logic live in separate API modules under `apps/api/src/modules/` with a
uniform `routes` → `service` → `repository` layering. Cross-cutting concerns
such as HTTP composition (`apps/api/src/http/`), `UnitOfWork` wiring
(`apps/api/src/uow.ts`), Drizzle database adapters (`apps/api/src/db/`),
configuration, provider transports, and technical utilities remain in shared
layers.

The content module keeps routes at its root and `services/content.service.ts`
as its stable service entrypoint. Draft writes, publication and lifecycle
changes, public reads, and editing policy live
in separate domain-prefixed files. Settings shares the draft persistence helper
and editing policy while retaining its own validation and audit actions. The
settings API checks entry type before history, publication, or lifecycle actions
so settings routes cannot operate on content entries. Required singleton
settings also remain enabled when drafts are saved. The tasks module likewise
keeps routes at its root and `services/tasks.service.ts` and
`repositories/tasks.repository.ts` as entrypoints; management, assignment,
points, read, and report operations are grouped in focused files. Repository
factories all receive the same `Queryable` from the current UnitOfWork scope,
including inside transactions.

The web application divides into two top-level feature domains under
`apps/web/src/features/`:

- `public-website/`: visitor screens, generated fallback content, runtime
  `/api/v1/public/site` polling (`ContentProvider`), and SEO metadata; and
- `member-website/`: unified authenticated shell (`MemberShell`, `MemberSidebar`,
  `MemberTopbar`, `MemberWorkspaceFrame`, `MemberAuthGate`), 3-hue design tokens,
  and a three-tier component hierarchy serving `member-website/admin/` (`/admin`)
  and `member-website/tasks/` (`/tasks`).

`AppProviders.jsx` excludes `/admin` from `ContentProvider`. The `/tasks`
workspace currently mounts the public content provider and therefore can poll
the public snapshot while open.

```mermaid
flowchart TD
  Router["App.jsx + AppProviders.jsx"] -->|"Public routes"| Public["features/public-website (ContentProvider -> /api/v1/public/*)"]
  Router -->|"/admin/*"| Admin["member-website/admin (useAdminWorkspace -> /api/v1/admin/*)"]
  Router -->|"/tasks/*"| Tasks["member-website/tasks (useTaskWorkspace -> /api/v1/tasks/*)"]
  Admin -->|"403 + active member session"| Tasks
```

## Runtime entrypoints

### Web

`apps/web/src/main.jsx` mounts the React router.
`apps/web/src/app/App.jsx` selects the public site, administration workspace, or
task workspace. The production build (`apps/web/scripts/`) prepares published
content, compiles Vite assets into `apps/web/dist`, and generates static SEO
routes; Cloudflare's static-assets Worker serves them.

The public build can fetch published content from `PUBLIC_API_URL`, validate and
sanitize the payload, generate route-specific HTML, and embed an outage fallback
snapshot. Runtime API polling updates content without waiting for a frontend
build. Search-engine metadata changes become crawlable after the queued
frontend deployment completes.

### API

| File                       | Runtime responsibility                                           |
| -------------------------- | ---------------------------------------------------------------- |
| `apps/api/src/app.ts`      | Runtime-neutral Hono composition using Web Request/Response APIs |
| `apps/api/src/uow.ts`      | `UnitOfWork` and Drizzle-backed repository composition boundary  |
| `apps/api/src/db/`         | Drizzle schema and Node/Hyperdrive PostgreSQL session adapters   |
| `apps/api/src/worker.ts`   | Cloudflare `fetch` and `scheduled` handlers                      |
| `apps/api/src/app.node.ts` | Node HTTP adapter used by local development and tests            |
| `apps/api/src/index.ts`    | Node database, auth, listener, and shutdown lifecycle            |

Worker requests create lazy, invocation-scoped PostgreSQL clients from
`HYPERDRIVE.connectionString` wrapped in a `UnitOfWork`. Transactions stay
pinned to one database client; Hyperdrive provides cross-invocation connection
management. Migrations (`apps/api/db/migrations`) and operational CLI scripts
(`apps/api/scripts/`) live outside `apps/api/src/` and never run inside HTTP or
cron handlers.

## Request flow

1. A request enters the API through the Worker or Node adapter.
2. Global middleware adds security headers and a request ID.
3. Exact-origin validation rejects unapproved origins. Mutating requests require
   an Origin header.
4. CORS, request-size limits, cache policy, and ETags are applied by route
   family.
5. Better Auth receives the original request before feature handlers parse JSON.
6. Public or authenticated feature routes validate input and call their service
   layer, which coordinates repositories via `UnitOfWork`.
7. Errors use a safe JSON envelope; unexpected server details are logged rather
   than exposed.

Public successful GET responses allow 30 seconds of CDN freshness plus 30
seconds of stale revalidation. Administrative responses, task workspace
responses, errors, and public mutations are `no-store`.

## Authentication and authorization

Workspace access is invitation-only and uses Google OAuth through Better Auth.
There is no local password or production authentication bypass.

- A valid, unexpired invitation is required for the first sign-in.
- `/admin/login` is the browser's unauthenticated administration route (with
  `/tasks/login` for the member task workspace). Protected deep links carry a
  validated, same-origin registered return path into the Google OAuth callback;
  unsafe return targets fall back to the workspace home.
- The session cookie is HTTP-only and verified against database state on each
  authenticated request.
- Disabling an account invalidates its workspace access.
- Owners manage settings, access, audit, rollback, deletion, failed jobs,
  manual point adjustments, and club-wide performance reports.
- Editors manage ordinary content, archives, media metadata, inquiry status, and
  their own assigned tasks within server-enforced limits.
- Members access only the `/tasks` workspace (`owner`/`editor` CMS routes reject
  `member` sessions with `403`).

Frontend visibility is not an authorization boundary. Every privileged action is
checked again in the API.

## Content and publication model

PostgreSQL is the source of truth. Better Auth owns user, session, account, and
verification tables. Application tables store:

- workspace invitations;
- stable content entries and immutable content revisions;
- media assets;
- inquiries;
- audit records;
- durable outbox jobs;
- database-backed rate limits; and
- tasks, task assignments, and the monthly point ledger.

Each content entry has a stable UUID and unique type/slug identity. Saving a
draft creates a schema-versioned JSONB revision. Publishing performs validation,
checks the expected entry version, replaces the active publication, records
audit information, and queues a frontend deployment job in one transaction.
Only one published revision can exist for an entry.

Rollback creates a new publication from historical content; it does not mutate
history. Unpublishing records a new lifecycle revision. Ordering and enabled
state belong to revisions, preventing draft metadata from leaking publicly.

Archive and delete are separate operations:

- archive removes an entry from the active administration view and unpublishes
  its live revision; unarchive returns it to editing without republishing;
- the first owner-only delete removes publication but retains read-only history
  and the slug; owner restore returns it to editing without republishing;
- a second owner-only delete permanently removes the entry and cascades its
  revision history; and
- individual revisions have no separate deletion endpoint.

## Task workspace and IST point ledger flow

Task coordination and contribution scoring run through `apps/api/src/modules/tasks`
and `apps/web/src/features/member-website/tasks`:

1. **Assignment**: Coordinators (`editor`) and owners create tasks with a
   deadline, priority, `max_points`, assignee list, and allocation policy
   (`auto_award_points = true` for instant jobs or `false` for evaluatory jobs).
2. **Deliverable submission**: Assignees submit completion notes and optional
   HTTPS proof links (`POST /api/v1/tasks/my-assignments/:id/submit`):
   - On-time submissions on instant jobs immediately transition to `completed`
     and record `+max_points` in `point_ledger`.
   - Late submissions on instant jobs (`late_fallback = true`) and all
     submissions on evaluatory jobs enter `pending_evaluation` for review.
3. **Evaluation & manual adjustments**: Task creators and owners evaluate
   queued deliverables (`approve` allocates `0..max_points` and writes an
   immutable `point_ledger` entry; `request_revision` returns the assignment to
   `revision_requested`). Owners may also record audited bonus or deduction
   entries (`POST /api/v1/tasks/points/adjust`).
4. **IST period attribution & reporting**: Task awards use the first submission
   timestamp's `Asia/Kolkata` (`UTC+05:30`) `YYYY-MM` month even when review
   happens later. Manual adjustments use the selected month. Monthly reports
   (`GET /api/v1/tasks/reports/monthly`) aggregate those ledger entries.

## Managed content

| Content type                    | Managed information                                                                 |
| ------------------------------- | ----------------------------------------------------------------------------------- |
| `site-settings`                 | Identity, links, footer contacts, legal copy, and the shared event action           |
| `page`                          | Route metadata, visibility, navigation labels, titles, descriptions, and SEO schema |
| `home`                          | Hero, status, introductory copy, badges, and CTA copy                               |
| `pillar`                        | Titles, descriptions, highlights, timeline, order, and visibility                   |
| `radar-hotspot`                 | Location, label, metric, category, and review state                                 |
| `marquee-item`                  | Label, emphasis, order, and visibility                                              |
| `case-page`, `case-study`       | Case-page copy, client context, metrics, tags, impacts, and media                   |
| `simulator-case`                | Scenario, questions, choices, correct answers, and server-only feedback             |
| `ticker-config`                 | Enablement, symbol lists, and disclosure text                                       |
| `member-page`, `team`, `member` | Directory copy, people, teams, skills, media, links, order, and visibility          |
| `connect-page`                  | Inquiry copy, audiences, contact channels, confirmations, and private recipients    |

Content is plain structured data. React performs escaping; raw editable HTML is
not part of the content model. Layout, component behavior, animations,
accessibility mechanics, and styling remain code-owned.

The event action is one shared setting. When disabled or when content freshness
cannot be established, event links must not render anywhere in the public
interface.

## Media and inquiries

The browser uploads media directly to Cloudinary using a short-lived signature.
The API validates the requested metadata before signing and independently checks
provider metadata on completion. JPEG, PNG, WebP, and AVIF are supported up to
10 MB. SVG and executable formats are rejected. Media referenced by any retained
revision cannot be deleted.

Inquiry submission requires consent, an allowed audience, a honeypot check, and
Turnstile verification. The application stores a peppered IP hash for abuse
controls rather than a raw visitor IP or user agent. The inquiry and email jobs
commit before the API returns success, so provider availability does not decide
whether the inquiry is retained.

## Durable jobs and scheduled work

Outbox logic lives in `apps/api/src/modules/jobs` (`jobs.routes.ts`,
`jobs.service.ts`, `jobs.repository.ts`, `jobs.handlers.ts`).

- A successful mutation asks `waitUntil()` to process a small batch for low
  latency.
- The daily cron (`0 0 * * *`) processes pending/retryable jobs and recovers
  stale leases.
- The weekly cron (`0 1 * * SUN`) performs retention and queues cleanup work.
- PostgreSQL status, lease timestamps, retry times, and attempt counters are the
  durable state.
- `FOR UPDATE SKIP LOCKED` allows safe concurrent claimers.

`waitUntil()` is an optimization, not the recovery mechanism. The scheduled
Worker and database state are authoritative.

## Architectural invariants

Changes must preserve these boundaries:

1. The browser does not receive secrets or trusted provider credentials.
2. `@kcf/contracts` validates data at application boundaries.
3. Routes own HTTP concerns; services coordinate domain workflows via
   `UnitOfWork`; Drizzle repositories own persistence; integrations own provider
   transport. Routes and services never import SQL or database drivers.
4. Multi-record business changes and their outbox work commit atomically.
5. Public payloads exclude simulator answers, notification recipients,
   attribution emails, and administrative metadata.
6. Scheduled recovery does not depend on a continuously running Node process.
7. Local verification, Worker dry runs, and provider smoke tests are reported as
   different levels of evidence.

## CMS frontend module ownership

Content and settings keep their route entrypoints in `admin/pages/content` and
`admin/pages/settings`. Both use `collection/` for lists, `editor/` for editor
composition, `forms/` for domain fields, and `hooks/` for state orchestration.
Page-local `*-api.js` modules own endpoint calls; `*-model.js` modules own editor
baselines and payload transformations; `*-selectors.js` modules derive records.
Settings event, social, and footer forms share one editor keyed by the underlying
site-settings entry ID, preserving unrelated and unsaved fields across sections.

Identical publication actions and revision history belong to `admin/components`;
their shared pure helpers belong to `admin/lib`. Domain forms and editor hooks
remain page-owned. Content member grouping lives in its collection selectors,
while member creation coordinates profile save and optional invitation separately.

Reusable image uploads live at the member-website root: `InlineMediaUpload` uses
`useMediaUpload` and `lib/media-upload.js`. The service validates the shared media
contract, signs the request, uploads to Cloudinary, and returns the server-verified
completed asset. It performs no UI notifications. The field owns feedback and
accepts label, disabled state, alt/caption, preview ratio/description and success
message options. Removing a field value does not delete an asset. Existing admin
authorization remains required; sharing the component does not grant task members
upload permissions. Media management is embedded in content editing rather than
exposed as a standalone admin page.
