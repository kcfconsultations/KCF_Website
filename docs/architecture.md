# System architecture

KCF Consulting is a single repository with two deployable applications and two
shared packages. Business content is managed through the web administration
workspace, persisted in PostgreSQL, and served through the API to the public
site.

## System context

```mermaid
flowchart LR
  Visitor[Public visitor] --> Web[kcf-website Worker]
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

| Path                 | Responsibility                                                                        |
| -------------------- | ------------------------------------------------------------------------------------- |
| `apps/web`           | React/Vite public website and administration workspace                                |
| `apps/api`           | Hono HTTP API, Worker entrypoint, Node adapter, integrations, and scheduled work      |
| `packages/contracts` | Strict Zod schemas and shared domain types                                            |
| `packages/db`        | Drizzle schema, migrations, seed content, and database utilities                      |
| `scripts`            | Public snapshot preparation, static route generation, and Worker runtime verification |
| `tests`              | Unit, DOM, HTTP, integration, build, and browser tests                                |
| `infra`              | Local PostgreSQL Compose configuration                                                |
| `.github/workflows`  | Verification and production deployment automation                                     |

Business capabilities use feature cohesion: authentication, content, inquiries,
media, administrators, jobs, simulators, and ticker logic live in separate API
modules. Cross-cutting concerns such as HTTP composition, configuration,
provider transports, and technical utilities remain in shared layers.

The web application follows the same ownership principle. Public and
administration features own their pages and internal UI, while the application
shell and truly cross-feature API client remain outside either feature.

## Runtime entrypoints

### Web

`apps/web/src/main.jsx` mounts the React router.
`apps/web/src/app/App.jsx` selects the public site or administration workspace.
The production build produces static assets in `apps/web/dist`; Cloudflare's
static-assets Worker serves them.

The public build can fetch published content from `PUBLIC_API_URL`, validate and
sanitize the payload, generate route-specific HTML, and embed an outage fallback
snapshot. Runtime API polling updates content without waiting for a frontend
build. Search-engine metadata changes become crawlable after the queued
frontend deployment completes.

The `/members` URL currently renders the Coming Soon screen internally. The
member page implementation and public member API remain in place for later
activation; there is no redirect to a separate `/coming-soon` route.

### API

| File                       | Runtime responsibility                                           |
| -------------------------- | ---------------------------------------------------------------- |
| `apps/api/src/app.ts`      | Runtime-neutral Hono composition using Web Request/Response APIs |
| `apps/api/src/worker.ts`   | Cloudflare `fetch` and `scheduled` handlers                      |
| `apps/api/src/app.node.ts` | Node HTTP adapter used by local development and tests            |
| `apps/api/src/index.ts`    | Node database, auth, listener, and shutdown lifecycle            |

Worker requests create invocation-scoped PostgreSQL clients from
`HYPERDRIVE.connectionString`. Transactions stay pinned to one database client;
Hyperdrive provides cross-invocation connection management. Migrations never run
inside HTTP or cron handlers.

## Request flow

1. A request enters the API through the Worker or Node adapter.
2. Global middleware adds security headers and a request ID.
3. Exact-origin validation rejects unapproved origins. Mutating requests require
   an Origin header.
4. CORS, request-size limits, cache policy, and ETags are applied by route
   family.
5. Better Auth receives the original request before feature handlers parse JSON.
6. Public or authenticated feature routes validate input and call their service
   or repository logic.
7. Errors use a safe JSON envelope; unexpected server details are logged rather
   than exposed.

Public successful GET responses allow 30 seconds of CDN freshness plus 30
seconds of stale revalidation. Administrative responses, errors, and public
mutations are `no-store`.

## Authentication and authorization

Administration is invitation-only and uses Google OAuth through Better Auth.
There is no local password or production authentication bypass.

- A valid, unexpired invitation is required for the first sign-in.
- `/admin/login` is the browser's sole unauthenticated administration route.
  Protected deep links carry a validated, same-origin registered admin return
  path into the Google OAuth callback; unsafe return targets use the dashboard.
- The session cookie is HTTP-only and verified against database state on each
  administrative request.
- Disabling an account invalidates its administrative access.
- Owners manage settings, access, audit, rollback, deletion, and failed jobs.
- Editors manage ordinary content, archives, media metadata, and inquiry status
  within server-enforced limits.

Frontend visibility is not an authorization boundary. Every privileged action is
checked again in the API.

## Content and publication model

PostgreSQL is the source of truth. Better Auth owns user, session, account, and
verification tables. Application tables store:

- administrator invitations;
- stable content entries and immutable content revisions;
- media assets;
- inquiries;
- audit records;
- durable outbox jobs; and
- database-backed rate limits.

Each content entry has a stable UUID and unique type/slug identity. Saving a
draft creates a schema-versioned JSONB revision. Publishing performs validation,
checks the expected entry version, replaces the active publication, records
audit information, and queues a frontend deployment job in one transaction.
Only one published revision can exist for an entry.

Rollback creates a new publication from historical content; it does not mutate
history. Unpublishing records a new lifecycle revision. Ordering and enabled
state belong to revisions, preventing draft metadata from leaking publicly.

Archive and delete are separate operations:

- archive removes an entry from the active administration view but does not
  unpublish it;
- restore returns it to the active workspace;
- owner-only deletion unpublishes the entry while retaining read-only revision
  history and reserving its slug; and
- individual revisions are never deleted through the application.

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

Outbox logic remains in `apps/api/src/modules/jobs`.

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
2. Contracts validate data at application boundaries.
3. Routes own HTTP concerns; repositories own SQL; services coordinate business
   workflows; integrations own provider transport.
4. Multi-record business changes and their outbox work commit atomically.
5. Public payloads exclude simulator answers, notification recipients,
   attribution emails, and administrative metadata.
6. Scheduled recovery does not depend on a continuously running Node process.
7. Local verification, Worker dry runs, and provider smoke tests are reported as
   different levels of evidence.
