# Backend and content architecture

## Ownership and layout

```text
apps/web       Existing React/Vite public views plus /admin
apps/api       Express 5, Better Auth, publication, media, inquiry/outbox services
packages/contracts  Versioned, strict Zod payload and request schemas
packages/db    Drizzle tables, committed SQL migrations, seed and bootstrap tools
infra          PostgreSQL 17 Docker Compose
scripts        Safe public snapshot and route/SEO generation
```

The API uses feature modules under `apps/api/src/modules`, with related routes and
services kept together. `app.ts` composes the HTTP stack; `index.ts` starts the
server and workers. Shared HTTP middleware, provider integrations, configuration,
and worker scheduling have separate directories. See the [API development guide](../apps/api/README.md)
for the directory map, dependency conventions, and middleware ordering.

The frontend has matching `features/public-site` and `features/admin` areas.
Each owns its screens, UI, and helpers; `shared` contains the API client and
verification widget used by both. `app` selects the area and attaches public
content state only to public routes. See the [frontend learning guide](../apps/web/README.md)
for the old-to-new structure, ownership rules, and a request walkthrough.

PostgreSQL is the source of truth. Production uses Neon with a pooled runtime URL and direct migration URL. Cloudflare Pages hosts the web bundle; an always-on Render service hosts the API and background worker. Cloudinary stores public images; Gmail API delivers transactional messages using a dedicated sender OAuth client and refresh token, separate from admin sign-in. R2 is an unimplemented future S3-compatible alternative, not a second active media backend.

## Admin content inventory

| Collection             | Editable business data                                                                                                             |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| site-settings (owner)  | Identity, logo/social image, URLs, email/social/legal links, footer, intro, 404 copy, event enabled/label/HTTPS URL                |
| page                   | Fixed route ID/path, visibility, navigation labels, title, description, schema type, optional social image                         |
| home                   | Hero/status/copy/badges, pillar introduction, radar badges, CTA copy                                                               |
| pillar                 | Icon choice, title/tag/descriptions, highlights, timeline, order and visibility                                                    |
| radar-hotspot          | Location, label, metric, tag, category, review marker                                                                              |
| marquee-item           | Label, emphasis, order and visibility                                                                                              |
| case-page / case-study | Page copy, client/industry, metric, overview, tags, impacts, cover                                                                 |
| simulator-case         | Scenario, difficulty, questions, options, one correct answer each, server-only feedback                                            |
| ticker-config          | Enablement, supported IN/US symbol watchlists, disclosure; never editable prices                                                   |
| member-page / team     | Page/empty-state copy, team name/description                                                                                       |
| member                 | Slug, name, role/type, cohort/year, biography, skills, teams, credits, placements, image, links, featured, ordering and visibility |
| connect-page           | Copy, audiences, contact channels, confirmation, private notification recipients                                                   |

All collections also support a needsReview marker. Existing unsupported claims are flagged, not replaced with invented achievements. Member seeds are deliberately empty. Copy is plain text rendered through React escaping; raw HTML is not accepted/rendered. Layout, CSS classes, globe geometry, animations and accessibility mechanics remain code-owned.

## Database and publication

Better Auth owns user/account/session/verification tables. Application tables are admin_invites, content_entries, content_revisions, media_assets, inquiries, audit_logs, outbox_jobs and rate_limits.

Entries have stable UUIDs and immutable unique type/slug pairs. Each explicit draft save creates a new schema-versioned JSONB revision; typing unsaved changes in the browser does not create history. Publish locks the entry, checks its expected version, validates content/media, archives the old publication, creates the new publication, audits and enqueues a deploy job in one transaction. A partial unique index guarantees at most one published revision per entry. Rollback creates a new publication; historical payloads remain immutable. Unpublish archives the live revision and records a new unpublished revision with the acting user's attribution. Ordering and visibility belong to revisions, so drafts cannot leak through metadata.

Revisions snapshot author email separately from publisher and acting-user emails. Publishing retains the source draft's writer and records the publisher; source_revision_id links back to that draft or restored version. The admin history includes these emails and action timestamps, including old publications that are no longer live. Migration 0004 treats pre-existing publication authors as publishers, marking unknown original writers honestly instead of guessing. Known seed/demo actors display as system content. Attribution is never included in public snapshots.

Members, Teams, Case studies, Simulator cases and Radar hotspots have shared entry-level archives. Owners and editors can archive/restore; archived entries leave active content lists and dashboard summaries but remain published until separately unpublished or deleted. Archived entries must be restored before edits/publication. Archive/restore actions increment the entry's concurrency version and are audited, without rewriting content revisions.

Only owners can delete these five collection types. Deletion is a retained-history removal: deleted_at is set, any live revision is unpublished, a rebuild is queued, and the event is audited atomically. Owners can inspect read-only histories in the Deleted view; deleted entries cannot be edited or republished. Slugs remain reserved, preventing reseeding from recreating a deleted entry. Historical media references remain protected. No API or UI allows deleting individual revisions. Required singleton settings cannot be archived or deleted.

Owner: all actions, global settings, invites/access, audit, rollback, collection/inquiry/media deletion and deleted-content history. Editor: content drafts/publish/unpublish, shared archive/restore, media uploads/metadata, inquiry management and CSV. Admin sessions are Google-only, HTTP-only, verified against the database on each request. New users require a live invitation; disabling an account revokes its sessions.

## API surface

Public /api/v1/public: GET site, pages/:slug, pillars, cases, members, ticker; POST simulators/:slug/evaluate, inquiries. Members supports q/type/team/offset. Simulator evaluation requires the published revision ID and rejects stale challenges. Site is a single safe public snapshot; answer/feedback flags and notification recipients are stripped.

Admin /api/v1/admin: me, dashboard, templates, content (POST, GET, PUT/DELETE :id), :id/revisions and :id/publish|unpublish|rollback|archive|unarchive; media sign/complete/references/metadata/delete; inquiries list/export/status/delete; invites and users/access; audit; jobs and retry. GET content?includeDeleted=true is owner-only. Archive/unarchive/delete require expectedVersion just like content edits. Mutations require an exact allowed Origin. Auth is /api/v1/auth/*; health probes are /health/live and /health/ready.

Public GETs have strong ETags and 30-second CDN freshness plus 30-second stale revalidation. Admin, errors and public POSTs are no-store. Browser snapshots refresh every 30 seconds/on focus, retaining content on outages. Event links fail closed if freshness cannot be established; simulator answers require the API.

## Media, inquiries and jobs

Signed direct browser uploads support JPEG/PNG/WebP/AVIF up to 10 MB. The API checks metadata before signing and independently reads Cloudinary metadata on completion; mismatches/oversize are destroyed. SVG and executables are rejected. Alt text is required at publication. Assets referenced anywhere in retained revision history cannot be deleted, preserving rollback safety. Abandoned uploads are cleaned after one day. Only public website assets belong in this CDN.

Inquiries require consent, an allowed audience, honeypot and Turnstile. A peppered IP hash supports database-backed abuse limits; raw visitor IPs and user agents are not saved by the application. Request UUIDs deduplicate submissions. The inquiry and two email jobs commit before returning success; browser retries never depend on email availability.

The worker uses PostgreSQL SKIP LOCKED, leases, exponential retry and eight-attempt failure states. Gmail authorization/permission and malformed-message failures fail immediately; missing local configuration and transient failures retry, honoring Retry-After. Owners can retry failures. Message IDs are stable per outbox job and Gmail response IDs are recorded in completed job payloads. Gmail has no send idempotency key: an uncertain response or crash after Gmail accepts a message can produce a duplicate on retry. A completed job means API acceptance, not guaranteed inbox delivery.

Invitations and their email jobs commit atomically, including the bootstrap owner invitation. Reissuing an invitation gives it a fresh ID; queued jobs recheck the invitation before sending and skip revoked, expired, accepted or superseded invitations. The email links to the trusted ADMIN_APP_URL; Google sign-in and the invitation record still control access. A revocation after the worker's check cannot recall an in-flight email, but the revoked invitation cannot grant access.

Default retention is 12 months for inquiry data and related email jobs; completed jobs expire after 30 days. Review Gmail Sent mail, provider/platform access-log and backup retention separately: application retention cannot delete those copies.

## Static content

Builds fetch PUBLIC_API_URL when configured, fail safely if unavailable, remove private payloads, generate canonical HTML per enabled route, sitemap, Open Graph and JSON-LD, and embed a public fallback snapshot. A checked-in snapshot supports first boot without an API. Only /admin and /admin/* rewrite to admin.html; unknown public routes keep a real static 404. Runtime edits do not wait for a frontend build; crawlable metadata waits for the queued deployment.

The original globe layout/geometry code lives in apps/web/src/features/public-site/lib, with its tests retained. The legacy standalone stock proxy has been consolidated into apps/api; no second unauthenticated administration server exists.
