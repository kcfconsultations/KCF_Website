# KCF architecture and ownership map

Reviewed 2026-12-06 against the current working tree. This is a
navigation reference; verify files before modifying behavior. Read
[requirements and gaps](skills/kcf-memory/references/requirements.md) for known
differences between documentation and implementation. Code paths below are
relative to the repository root.

CMS and API module ownership paths below reflect the sprint refactors. The
source index records the reviewed working tree after the documentation refresh.

## Runtime and package boundaries

| Area | Entry / owner | Responsibility |
| --- | --- | --- |
| Browser | apps/web/src/main.jsx, app/App.jsx, app/AppProviders.jsx | React 19/Vite; public, CMS, tasks and isolated event route selection |
| Public | apps/web/src/features/public-website/ | Home, events, members, connect, SEO and snapshot fallback |
| Event microsite | apps/web/src/features/event/ | Isolated, swappable `/event` and `/event/*` microsite (`EventApp.jsx` + `event.manifest.js`); bypasses `ContentProvider` |
| Member shell | apps/web/src/features/member-website/{layout,components,hooks,lib,styles}/ | Shared authenticated UI, theme, dialogs, feedback and safe return paths |
| CMS | apps/web/src/features/member-website/admin/ | /admin dashboard, settings, content, inquiries, team access, audit, jobs |
| Tasks | apps/web/src/features/member-website/tasks/ | /tasks overview, my-tasks, manage, reviews, reports |
| API composition | apps/api/src/app.ts, http/{public,admin}.router.ts | Runtime-neutral Hono middleware and route assembly |
| Worker | apps/api/src/worker.ts | fetch and scheduled; creates/closes invocation-scoped database and auth resources |
| Local API | apps/api/src/index.ts, app.node.ts | Node HTTP adapter, connection pool and shutdown; no automatic outbox scheduler |
| Persistence | apps/api/src/uow.ts, db/{client,ports,schema,index}.ts | UnitOfWork, repositories, transactions and Drizzle/pg adapters |
| Contracts | packages/contracts/src/ | Shared Zod content, roles, tasks, inquiries, media, primitives and HttpError |
| Operations | apps/api/scripts/, apps/web/scripts/, .github/workflows/ci.yml | Migrations, seeds, invitations, snapshot/build, runtime tests and deployment |

Web and API consume @kcf/contracts without importing each other's implementation.
Contracts do not depend on apps or DB drivers. Frontend ownership runs
app -> features -> shared; public/member internals remain separate. Shared member
primitives belong at member-website root; panel-only patterns stay inside their
panels. Page-private components stay beside their page.

API routes own HTTP; services coordinate domain operations through UnitOfWork;
repositories own queries; integrations own provider transport. Some modules reuse
existing repositories instead of defining one. Auth includes the Better Auth
adapter integration. Transactions pin one PostgreSQL client; Worker clients are
lazy/invocation-scoped and Hyperdrive handles cross-invocation pooling.

## End-to-end flows

1. Public request -> Hono public router -> content repository -> publicPayload
   sanitization -> ContentProvider. Polling runs every 30 seconds and on focus,
   aborts obsolete requests, retains the last good snapshot, and disables event
   anchors when freshness fails. Vite chooses .cache/published-seed.json when it
   exists, otherwise the checked-in public fallback. AppProviders currently
   excludes /admin and /event; /tasks still mounts the public provider.
2. CMS editor -> shared API client -> authenticated admin router -> content or
   settings service -> version-checked transaction -> revision + audit + deploy
   outbox job. Runtime content refresh and rebuilt static metadata are separate.
3. Google login -> Better Auth -> verified email/live invite -> user + accepted
   invitation -> DB-backed session. Browser return paths are same-origin,
   registered workspace routes. API rechecks roles/disabled state on each request.
4. Inquiry -> validation/Turnstile/rate limit -> deduplicated inquiry plus admin
   and visitor mail jobs in one transaction -> later Gmail delivery.
5. Media -> API signs metadata -> browser uploads to Cloudinary -> API verifies
   provider metadata -> ready asset. Publication requires ready accessible media
   with alt text; deletion checks every retained content revision.
6. Task creation -> assignments and optional mail jobs -> assignee submission ->
   instant on-time completion or pending evaluation -> approval/revision ->
   immutable award ledger + audit. IST month follows first submission, even when
   evaluation happens later. Owner adjustments specify the month explicitly.
7. Outbox -> transactional SKIP LOCKED claim -> provider handler -> completed,
   pending retry or failed. Minute cron recovers stale leases; hourly cleanup
   handles retention. waitUntil is an optimization, not durable scheduling.

## API feature routing

Module paths below are under apps/api/src/modules/. Route prefixes are
/api/v1/public, /api/v1/admin, /api/v1/tasks and /api/v1/auth; health is unversioned.

| Module | Responsibility / important companions |
| --- | --- |
| auth | Better Auth, invitation checks, middleware, authorization.ts; Google only |
| administrators | Invitations including bulk member/editor invites, revocation, role/disabled updates; last-owner and self-change protection |
| audit | Owner-only audit listing; uow.ts provides recordAudit |
| content | Routes at content root; services/content.service.ts re-exports public, draft and lifecycle services and policy; repositories/content.repository.ts owns entries/revisions |
| settings | site-settings, ticker-config, radar-hotspot routes; reuses content repository, publication/lifecycle services, editing policy and draft persistence while retaining its own audit actions; ID actions reject non-settings content and singleton drafts must stay enabled |
| dashboard | Counts, drafts, publications, settings/media/job summaries |
| health | live, ready (DB ping), release (configured SHA) |
| inquiries | Validated/deduplicated intake, admin list/export/status/delete |
| jobs | Claims, retries, cleanup, jobs.handlers.ts provider effects |
| media | Sign/complete/list/metadata/references/delete |
| tasks | 15 routes at tasks root; services/tasks.service.ts re-exports read, management, assignment and points services; repositories/tasks.repository.ts composes same-session query groups; services/tasks.reports.service.ts computes monthly KPIs, alerts, drilldown and CSV |
| ticker | Configured watchlist and stale disclosures; market-hours.ts uses NSE/US local weekday session windows |

Technical helpers: http/middleware.ts (origin, credentialed CORS, security,
256 KiB JSON limit, safe errors), shared/security.ts (hash/rate limit),
shared/csv.ts (CSV safety), shared/validation.ts (params), integrations/
(Cloudinary, Gmail, Turnstile, Yahoo Finance/Finnhub market transport).
Better Auth must receive the original Request body. Public successful GETs have
ETags and 30-second CDN freshness/stale revalidation; private responses and
mutations/errors use no-store.

## Frontend navigation

Paths in this section are under apps/web/src/features/ unless stated otherwise.

| Surface | Open these files first |
| --- | --- |
| Public shell / routing | public-website/styles/public-typography.css, PublicSite.jsx, routes/PublicRoutes.jsx, layout/PublicShell.jsx, Navbar.jsx, Footer.jsx, RouteSeo.jsx |
| Public content | public-website/content/ContentProvider.jsx, static-content.js, published-seed.json; hooks/usePublicSite.js |
| Home | public-website/pages/home/HomePage.jsx -> Hero, about-path/AboutPath, working-table/WorkingTable, CallToAction; RadarVisual is local; AboutSection, AboutCharterWindow and AboutMachineWindow remain unmounted for rollback |
| Visual helpers | public-website/components/CatalystEmberCanvas.jsx, SectionTitleUnderline.jsx, TitleUnderline.jsx; hooks/useScrollReveal.js; lib/radarLayout.js, globeStandGeometry.js |
| Events | public-website/pages/events/EventsPage.jsx, EventDossierDialog.jsx, events-data.js, events.css; static `/events` directory with standby/live registration card and archived Katadigm 1.0 panoramic vault |
| Members | public-website/pages/members/MembersPage.jsx, MemberCard.jsx; `"Team"` uses `text-public-accent`, omits FIC showcase and empty practice teams, and `/members` uses canonical `members` page SEO metadata and sitemap entry |
| Connect | public-website/pages/connect/ConnectPage.jsx; `"KCF"` uses `text-public-accent`, flush top alignment (`pt-[4.5rem]`), `mix-blend-screen` illustration; apps/web/src/shared/components/Turnstile.jsx |
| Shared workspace | member-website/layout/MemberShell.jsx, MemberSidebar.jsx, MemberTopbar.jsx, MemberWorkspaceFrame.jsx, MemberAuthGate.jsx |
| Theme/feedback | member-website/styles/palette.css, shell.css, components.css; hooks/useWorkspaceTheme.js, useMemberAuthActions.js; components/AppleToast.jsx, toast.js, ConfirmDialog.jsx, confirm.js |
| CMS auth/routing | member-website/admin/AdminApp.jsx, hooks/useAdminWorkspace.js, config/navigation.js, config/routes.js, routes/AdminRoutes.jsx |
| CMS content | member-website/admin/pages/content/ContentPage.jsx; collection/, editor/, forms/, fields/, hooks/; content-model.js owns baselines, content-selectors.js derives records and anchors ordering/views to `savedEntry` until draft save, content-api.js owns requests |
| Profile editing | member-website/admin/pages/content/forms/member/ owns form, creation dialog, template, slug and invitation rules; hooks/useMemberCreation.js owns save/invite retry; collection/MemberCollection.jsx and member-selectors.js group/sort by `savedEntry` (with alumni sections and collapsed Alumni state summary) |
| Site settings | member-website/admin/pages/settings/SettingsPage.jsx; collection/, editor/, forms/, hooks/; settings-model.js owns section merges, settings-selectors.js anchors collection order to `savedEntry`; event/social/footer share one site-settings editor |
| Shared CMS and uploads | admin/components/AdminEntryActions.jsx and AdminRevisionHistory.jsx; admin/lib/editor-state.js, entry-state.js (derives `"Saved draft (unpublished)"` and palette-scoped `data-entry-state` across collapsed/expanded/dashboard/history views) and revision-format.js; member-website/components/InlineMediaUpload.jsx -> hooks/useMediaUpload.js -> lib/media-upload.js; upload still requires admin API permissions |
| Remaining CMS screens | member-website/admin/pages/{dashboard,inquiries,administrators,activity,jobs}/; URL keys for the last three are admins, audit, jobs |
| Tasks | member-website/tasks/TasksApp.jsx, hooks/useTaskWorkspace.js, config/{navigation,routes}.js, utils/formatters.js |
| Task screens | member-website/tasks/pages/{overview,my-tasks,reviews,manage,reports}/; private forms/cards/modals stay with their page |
| HTTP transport | apps/web/src/shared/api/client.js |

CMS content tabs expose member and team. Settings tabs
expose event, social, footer, ticker and radar. This UI partition is not an API-wide
type restriction: /admin/content without scope can list other types.
Media upload is an inline content field using shared member-website components,
hooks and lib. There is no standalone media page; the media API remains active.
Shared member UI uses --member-* tokens (admin/tasks aliases), light/dark parity,
native dialogs, explicit labels and focus/reduced-motion conventions. Theme
preference uses kcf_workspace_theme. Detailed visuals belong in apps/web/README.md
and docs/ui-conventions.md and docs/color-palette-architecture.md.

User colour vocabulary (explicitly requested 2026-11-16): **cardinal red** means
`#DC2626`, the underline colour (`--public-accent` / `--ap-accent`), rather than
the darker action fill or lighter link ink. About Path's "doctors for businesses."
caption uses this accent; its "Basically," prefix stays muted at the user's request.
Home `CallToAction` accents "curiosity", `EventsPage` accents "Registrations", `MembersPage` accents "Team", and
`ConnectPage` accents "KCF" with `--public-accent` (`text-public-accent`).

Public text is scoped to `.public-site` via `public-website/styles/public-typography.css`
(reviewed 2026-12-02): IBM Plex Sans headings, Source Sans 3 body/controls, neutral
slate ink, cardinal actions and semantic result colors. Headings stay
neutral and static; Members uses a plain heading instead of per-letter colors,
and the Home hero headline uses flat `--public-ink` with `--public-accent`
emphasis (no hover tilt or glow). `RadarVisual.jsx` renders the SVG `K`/`C`/`F`
monogram inside radar rings without the former Three.js globe. `Footer.jsx`
displays `kiit-logo.png` and `ksac-logo.png` in the bottom-right corner. Workspace
themes retain separate font tokens.

The home About journey lives in `home/about-path/` (reviewed 2026-12-02):
local copy (five stops, seven timeline segments), pure timeline/geometry/scramble,
cached SVG samples and an imperative scroll engine, sharing `TitleUnderline` (on
`"Consulting, decoded."` and `"So… what is consulting?"`) and
`CatalystEmberCanvas` with `public-website`. It pins a constellation-to-circuit
story, with a full static SSR and reduced-motion layout, live preference cleanup
and focus-aware final link.
The How we do it stop uses pure `reading-beat.js`, holding camera/pulse at
measured card centres while all four headings underline before departure
(total budget 475vh; all phases remain scroll-driven and reversible; `progress.js`
shares the math). On mobile (`< 768px`), How we do it scales card spacing with
`svh` to fit its heading and four cards within the mobile viewport.
`branch-progress.js` gates KCF track strokes and pulse heads on actual signal
arrival at each split/tap, preventing branches from powering early.
The preceding bulb stop's `illustrations/idea-bulb/` renders an inverted
Connect-style sketch bulb, continuous coiled wire and scroll-driven
current with a prominent halo/drop-shadow edge glow when powered, placed right on
desktop or below text on narrow screens, with `"Every branch fits"` in solid
cardinal red without an underline (`ap-accent-text`).
The final stop (`"The Next Move"`) routes a single centred main trace with arc-length spark tracking
on mobile (`< 768px`) and renders only the `"Meet the team"` `/members` link via
`useEntries("page")`. Original About files are retained unmounted. The intro
decode uses shrinking in-flow glyph cells and seeded 40–100% accent coverage,
replacing only that word's underline (reviewed 2026-11-16); the Follow the line
cue/sentence was removed at user request.
See the folder README for rollback and tuning.

The home domains section uses isolated `home/working-table/` HTML/CSS/SVG desk
artifacts and a selected-domain inspector for the five domains (`Marketing & Ops`,
`Public & Corporate Relation`, `Project & R&D`, `Tech & Creative`,
`Event Management`; reviewed 2026-12-06). The previous `StrategicDomainsAccordion.jsx`
remains unmounted for design rollback; switching requires only the import and
component in `HomePage.jsx`.

## Persistence and contracts

Actual SQL tables in apps/api/src/db/schema.ts: user, session, account,
verification, admin_invites, content_entries, content_revisions, media_assets,
inquiries, audit_logs, outbox_jobs, rate_limits, tasks, task_assignments,
point_ledger, event_campaigns, event_registrations, event_evaluations,
event_feedback. Eleven committed migrations (0000 through 0010) and Drizzle
metadata live in apps/api/db/migrations/. Review both schema and migration SQL
for changes.

Important uniqueness: type/slug, entry/version, one published revision per entry,
task/assignee, one non-null assignment ledger award, and event campaign slug /
registration requestId / shortCode / qrToken / lower(roll_no) / lower(email) /
proctor evaluation / event feedback (campaignId + lower(email)). Permanent content
delete cascades revision history. Soft delete/archive removes publication;
restoring does not automatically republish. See requirements for remaining
product gaps.

Contracts are domain modules exported by packages/contracts/src/index.ts:
content.contracts.ts (11 content types and public sanitization),
roles.contracts.ts, tasks.contracts.ts (including IST helpers),
events.contracts.ts, inquiries.contracts.ts, media.contracts.ts, primitives.ts
and errors.ts. Keep inquiry recipients out of public snapshots. Do not mistake
public profile data for account/session records.

## Inventory and operational references

[The source index](skills/kcf-memory/references/source-index.json) provides exact
authored-text paths and fingerprints, including migrations, tests and scripts.
Use targeted rg searches for symbols rather than treating the map as exhaustive.
[Development and operations](skills/kcf-memory/references/workflows.md) maps
commands to validation boundaries and explains deployment/recovery ownership.
[The docs index](../docs/README.md) routes to maintained human-facing guides.
