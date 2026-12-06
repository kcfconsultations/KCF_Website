# HTTP API

The API is served locally from `http://localhost:3001` and targets
`https://api.kcfkiit.in` in production. All application endpoints use the
`/api/v1` prefix; health probes are unversioned.

The implementation and Zod schemas remain the source of truth. This document
describes the stable route families and cross-cutting behavior rather than
duplicating every request field.

## Protocol conventions

- Request and response bodies use JSON unless an endpoint explicitly returns
  CSV or XLSX.
- Administrative authentication uses an HTTP-only Better Auth session cookie.
- Browser requests include credentials.
- Mutating requests require an exact allowed `Origin`; unknown origins receive
  `403`.
- JSON request bodies are limited to 256 KiB.
- Every response receives an `X-Request-ID`.
- Successful public GET responses use ETags and CDN caching.
- Administrative responses, mutations, and errors use `Cache-Control: no-store`.

Validation failures return `422`; malformed JSON returns `400`; unique conflicts
return `409`; authorization failures return `401` or `403`; unknown endpoints
return `404`. Unexpected failures return a generic `500` message.

Typical error body:

```json
{
  "error": "Validation failed",
  "issues": []
}
```

The `issues` field is present only for schema validation errors.

## Health

| Method | Route           | Authentication | Purpose                                        |
| ------ | --------------- | -------------- | ---------------------------------------------- |
| GET    | `/health/live`  | None           | Confirms that the HTTP runtime is responding   |
| GET    | `/health/ready` | None           | Confirms that the runtime can query PostgreSQL |
| GET    | `/health/release` | None         | Returns the configured release commit marker   |

Readiness is the deployment and operational smoke-test endpoint.

## Authentication

Better Auth is mounted at `/api/v1/auth/*`. Google social sign-in is protected
by database-backed rate limiting and Turnstile. The Google callback must match
the configured `BETTER_AUTH_URL`.

Authentication routes are owned by Better Auth and may evolve with that library.
Frontend code should use the configured auth client rather than hard-coding
internal Better Auth endpoints beyond the supported sign-in flow.

The browser starts social sign-in from `/admin/login` or `/tasks/login` via the
shared `MemberAuthGate`. Its callback URL may be a registered `/admin/<section>`
or `/tasks/<section>` deep link, including query and fragment data, validated
against the same browser origin (`safeAdminReturnTo` / `safeTasksReturnTo`)
before the request reaches Better Auth. The API remains authoritative for
invitation, session, and role checks.

## Public routes

Base path: `/api/v1/public`

| Method | Route                        | Purpose                                                         |
| ------ | ---------------------------- | --------------------------------------------------------------- |
| GET    | `/site`                      | Complete safe public snapshot, including referenced ready media |
| GET    | `/pages/:slug`               | One enabled page definition                                     |
| GET    | `/pillars`                   | Published pillar entries                                        |
| GET    | `/members`                   | Filterable, paginated published member entries                  |
| GET    | `/ticker`                    | Market data with freshness and disclosure information           |
| POST   | `/inquiries`                 | Persist a consented, verified contact inquiry                   |

`GET /members` supports:

| Query    | Meaning                                              |
| -------- | ---------------------------------------------------- |
| `q`      | Case-insensitive search, truncated to 200 characters |
| `type`   | Exact member type                                    |
| `team`   | Required team slug                                   |
| `offset` | Non-negative result offset                           |

Responses contain at most 50 members per page.

Inquiry submission uses a request UUID for deduplication and a Turnstile token.
Persistence succeeds independently of immediate Gmail delivery.

## Administrative routes

Base path: `/api/v1/admin`. Every route requires an authenticated,
database-backed administrator session.

### Workspace and content

| Method | Route                          | Minimum role | Purpose                          |
| ------ | ------------------------------ | ------------ | -------------------------------- |
| GET    | `/me`                          | Editor       | Current actor                    |
| GET    | `/dashboard`                   | Editor       | Workspace summary                |
| GET    | `/templates`                   | Editor       | Maintained content templates     |
| GET    | `/content`                     | Editor       | Active and archived content      |
| GET    | `/content?scope=content`       | Editor       | CMS collection types only        |
| GET    | `/content?includeDeleted=true` | Owner        | Include retained deleted entries |
| POST   | `/content`                     | Editor       | Create an entry and draft        |
| PUT    | `/content/:id`                 | Editor       | Save a version-checked draft     |
| GET    | `/content/:id/revisions`       | Editor       | Immutable revision history       |
| POST   | `/content/:id/publish`         | Editor       | Publish a saved revision         |
| POST   | `/content/:id/unpublish`       | Editor       | Remove the live publication      |
| POST   | `/content/:id/rollback`        | Owner        | Publish from retained history    |
| POST   | `/content/:id/archive`         | Editor       | Archive an active entry          |
| POST   | `/content/:id/unarchive`       | Editor       | Restore an archived entry        |
| POST   | `/content/:id/restore`         | Owner        | Restore a deleted entry          |
| DELETE | `/content/:id`                 | Owner        | Delete, then permanently delete  |

Draft and lifecycle mutations use expected-version checks. A stale editor must
resolve the conflict rather than overwrite another user's work. Archive and
first deletion remove live publication while retaining revisions; unarchive
and restore do not republish. A second owner deletion permanently removes the
entry and its revision history.

### Settings

Settings routes operate on `site-settings`, `ticker-config`, and
`radar-hotspot` entries only. Site-settings writes require an owner; editors
can manage ticker and radar entries. Required singleton settings must remain
enabled. Rollback, delete, restore, and `includeDeleted=true` require an owner.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/settings/templates` | Settings templates |
| GET | `/settings` | Settings entries; `includeDeleted=true` is owner-only |
| POST | `/settings` | Create a settings draft |
| PUT | `/settings/:id` | Save a version-checked draft |
| GET | `/settings/:id/revisions` | Revision history |
| POST | `/settings/:id/publish` | Publish a saved revision |
| POST | `/settings/:id/unpublish` | Remove a live publication where allowed |
| POST | `/settings/:id/rollback` | Owner-only historical publication |
| POST | `/settings/:id/archive` | Archive a collection setting |
| POST | `/settings/:id/unarchive` | Restore an archived collection setting |
| POST | `/settings/:id/restore` | Owner-only restore of a deleted setting |
| DELETE | `/settings/:id` | Owner-only deletion |

Settings ID routes reject IDs belonging to non-settings content. Lifecycle
actions follow the content rules above; required singleton entries cannot be
archived or deleted.

### Media

| Method | Route                   | Minimum role | Purpose                                           |
| ------ | ----------------------- | ------------ | ------------------------------------------------- |
| GET    | `/media`                | Editor       | List media assets                                 |
| POST   | `/media/sign`           | Editor       | Validate metadata and create a provider signature |
| POST   | `/media/:id/complete`   | Editor       | Verify uploaded provider metadata                 |
| GET    | `/media/:id/references` | Editor       | List retained content references                  |
| PATCH  | `/media/:id`            | Editor       | Update allowed metadata                           |
| DELETE | `/media/:id`            | Owner        | Delete an unreferenced asset                      |

The current CMS embeds upload in content editing; these media endpoints remain
available for signed upload, metadata, reference checks, and deletion.

### Inquiries

| Method | Route               | Minimum role | Purpose                |
| ------ | ------------------- | ------------ | ---------------------- |
| GET    | `/inquiries`        | Editor       | Paginated inquiry list |
| GET    | `/inquiries/export` | Editor       | CSV export             |
| PATCH  | `/inquiries/:id`    | Editor       | Change workflow status |
| DELETE | `/inquiries/:id`    | Owner        | Delete an inquiry      |

### Access, audit, and jobs

| Method | Route             | Minimum role | Purpose                                         |
| ------ | ----------------- | ------------ | ----------------------------------------------- |
| GET    | `/invites`        | Owner        | List invitations and accounts                   |
| POST   | `/invites`        | Owner        | Create or refresh an invitation and queue email |
| POST   | `/invites/bulk`   | Owner        | Invite eligible member accounts in bulk          |
| DELETE | `/invites/:id`    | Owner        | Revoke an invitation                            |
| PATCH  | `/users/:id`      | Owner        | Change role or enabled state                    |
| GET    | `/audit`          | Owner        | Read immutable audit events                     |
| GET    | `/jobs`           | Owner        | Inspect outbox jobs                             |
| POST   | `/jobs/:id/retry` | Owner        | Retry an eligible failed job                    |

The API prevents owners from accidentally removing their own required access
where doing so would violate account invariants.

## Task workspace routes

Base path: `/api/v1/tasks`. Every route requires an active, database-backed
workspace session (`member`, `editor`, or `owner`) and uses `Cache-Control: no-store`.
Period months (`YYYY-MM`) are computed in `Asia/Kolkata` (`UTC+05:30`).

| Method | Route | Minimum role | Purpose |
| --- | --- | --- | --- |
| GET | `/me` | Member | Current actor, IST month/lifetime points, sidebar counts, and urgent deliverables |
| GET | `/me/points-history` | Member | Personal monthly breakdowns and recent `point_ledger` entries |
| GET | `/my-assignments` | Member | Personal task assignments (`filter`: `all`, `action`, `waiting`, `completed`) |
| POST | `/my-assignments/:id/submit` | Member | Submit completion notes and HTTPS proof links (instant award if on time, else review queue) |
| GET | `/assignees` | Editor | Active workspace members eligible for task assignment |
| GET | `/managed` | Editor | Created/managed tasks with completion rollups (`?archived=true` optional) |
| GET | `/managed/:id` | Editor | Per-assignee status, submissions, and proof links for a managed task |
| POST | `/` | Editor | Create a task and assign selected workspace members |
| PATCH | `/:id` | Editor | Update task details, archive/restore status, or sync assignees (creator or owner) |
| GET | `/evaluations` | Editor | Pending deliverable evaluations (scoped to own tasks for editors; club-wide for owners) |
| POST | `/evaluations/:id` | Editor | Approve & allocate points (`0..maxPoints`) or request revisions (creator or owner) |
| GET | `/reports/monthly` | Owner | Club-wide monthly KPIs, operational alerts, and member reliability breakdown |
| GET | `/reports/monthly/export` | Owner | Monthly member performance CSV export |
| GET | `/reports/members/:userId` | Owner | Individual member monthly assignment and ledger audit drill-down |
| POST | `/points/adjust` | Owner | Record an audited manual bonus or deduction in `point_ledger` |

## Event recruitment and operations routes

Event applicant authentication uses isolated KIIT Google OAuth at `/api/v1/event-auth/*`.
Public event config lives at `GET /api/v1/public/events/:slug/config`.

Authenticated applicant routes live under `/api/v1/event-applicant/:slug/*` (`Cache-Control: no-store`):

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/me` | Current applicant session, existing registration, and submitted feedback |
| POST | `/register` | Submit registration (Turnstile + per-account 5/hr & per-IP 120/hr rate limits) |
| POST | `/feedback` | Upsert applicant 1–5 star website experience rating and optional comment |

Staff operations live under `/api/v1/events/:slug/*` and require an active workspace session (`member`, `editor`, `owner`, or singleton `office`) with `Cache-Control: no-store`.

| Method | Route | Minimum role | Purpose |
| --- | --- | --- | --- |
| GET | `/registrations` | Member | Filtered registrations list with domain/status counts |
| GET | `/registrations/:id` | Member | Full applicant dossier and evaluation history |
| DELETE | `/registrations/:id` | Office | Permanently delete a registration and cascade evaluations |
| GET | `/lookup` | Member | Lookup registration by operative code or QR token |
| POST | `/registrations/:id/check-in` | Member | Mark applicant present (`registered` → `being_evaluated`) |
| POST | `/registrations/walk-in` | Member | Create and immediately check in a walk-in applicant |
| GET | `/evaluations/queue` | Member | Proctor evaluation queue (optionally including already evaluated) |
| POST | `/registrations/:id/evaluations` | Member | Submit dynamic criteria rubric evaluation (`being_evaluated` → `evaluated`) |
| GET | `/nominations` | Member | Evaluated and nominated applicants with average scores |
| PATCH | `/registrations/:id/nomination` | Member | Toggle applicant between `evaluated` and `nominated` |
| POST | `/nominations/mass-invite` | Office | Queue interview invite emails for all `nominated` applicants |
| GET | `/feedback` | Editor | List applicant website experience ratings, comments, and aggregate summary |
| GET | `/export/:stage.xlsx` | Member | Two-sheet `.xlsx` workbook (`Registered & Queue` + `Evaluated & Selected` with dynamic criteria columns) |
| GET | `/export/:stage.csv` | Member | Single-sheet CSV export |

## Cache and resilience behavior

Public GETs use:

```text
public, max-age=0, s-maxage=30, stale-while-revalidate=30
```

The browser also retains the last valid public snapshot through transient
failures. Security-sensitive actions fail closed:

- event links disappear when current enablement cannot be established;
- inquiry submission reports failure rather than pretending delivery; and
- administrative data never falls back to a public snapshot.

## Changing the API

When adding or changing an endpoint:

1. update the appropriate feature route and service;
2. add or update a contract in `packages/contracts` when data crosses package
   boundaries;
3. preserve origin, authentication, size-limit, cache, and error behavior;
4. add HTTP and domain-level tests;
5. update this route inventory and any affected frontend documentation; and
6. treat a breaking response change as an explicit migration, not a silent
   refactor.
