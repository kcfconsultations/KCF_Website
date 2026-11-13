# KCF Consulting — Comprehensive Codebase Memory Map

Last calibrated: 2026-11-13 against working source tree.
Use this map for zero-token-waste file lookup, architectural routing, and component boundaries across `apps/web`, `apps/api`, and `packages/contracts`.

---

## 1. Monorepo Topology & Boundaries

```text
kcf-consulting/
├── apps/
│   ├── web/               # React 19 + Vite frontend (public + member workspaces)
│   └── api/               # Hono TypeScript API on Cloudflare Workers + local Node
├── packages/
│   └── contracts/         # Shared Zod contracts & HttpError (@kcf/contracts)
├── tests/                 # Node test runner + Playwright E2E suites
├── docs/                  # Maintained technical architecture & operations guides
├── .agents/               # Custom workspace skills, rules, and memory maps
└── compose.yaml           # Local PostgreSQL 17 test/dev container
```

### Strict Dependency Rules
- `apps/web` imports from `@kcf/contracts` and local files. **Never** imports `apps/api`.
- `apps/api` imports from `@kcf/contracts` and local files. **Never** imports `apps/web`.
- `packages/contracts` has **zero** dependencies on `apps/*` or database drivers.
- In `apps/web`: `app/ -> features/{public-website, member-website/{admin, tasks}} -> shared`. Features do not import each other's internal UI/state.

---

## 2. Web Application (`apps/web/`)

### Entrypoints & Shell Routing
- `index.html` → HTML Vite entrypoint.
- `src/main.jsx` → React 19 mount & `BrowserRouter`.
- `src/app/App.jsx` → Tri-way feature router (`PublicSite`, `AdminApp`, `TasksApp`).
- `src/app/AppProviders.jsx` → Mounts `ContentProvider` **only** for public routes (isolates `/admin` and `/tasks` from public CMS polling).
- `src/app/routes.js` → Route classification helpers (`isPublicRoute`, `isAdminRoute`, `isTasksRoute`).
- `src/styles/global.css` → Global CSS resets, typography, focus outlines, skip link.
- `src/shared/api/client.js` → Central `api(path, options)` fetch wrapper (`/api/v1/*`, JSON handling, `AbortSignal.timeout(15000)`).
- `src/shared/components/Turnstile.jsx` → Cloudflare Turnstile bot verification widget.

---

### Feature: Public Website (`apps/web/src/features/public-website/`)
- `PublicSite.jsx` → Public shell layout (`PublicShell`), SEO injector (`RouteSeo`), loader (`RupeeLoader`), and router (`PublicRoutes`).
- `routes/PublicRoutes.jsx` → Handles `/`, `/cases`, `/members`, `/connect`, and `/not-found`.
- `config/routes.js`, `config/site.js` → Public route constants, metadata, navigation links.
- `content/ContentProvider.jsx` → Context provider requesting `GET /api/v1/public/site` at runtime with interval refresh and focus revalidation.
- `content/published-seed.json`, `content/static-content.js` → Checked-in offline snapshot fallback.
- `hooks/usePublicSite.js` → Reads content context.
- `hooks/useScrollReveal.js` → `IntersectionObserver` scroll engine (reduced-motion safe).
- `lib/globeStandGeometry.js` → Calibrated 3D Three.js bearing contacts for `apps/web/public/globe-stand.png`.
- `lib/radarLayout.js` → 3D hotspot coordinates.
- `lib/seo.js`, `lib/social-links.js` → Meta tags, JSON-LD, and social URL resolvers.

#### Public Components & Layout
- `layout/PublicShell.jsx`, `Navbar.jsx`, `Footer.jsx` → Public chrome.
- `layout/RupeeLoader.jsx`, `LogoIntroSequence.jsx` → Intro animation sequence.
- `layout/RouteSeo.jsx` → Reactive route metadata & canonical tags.
- `components/CatalystEmberCanvas.jsx` → 65-particle canvas simulation with thermal cursor attraction.
- `components/ModalDialog.jsx` → Native `<dialog>` modal portal (accessible focus containment).
- `components/SectionTitleUnderline.jsx` → Glowing 44px lead bar + 3px apex dot + 140px guide track.
- `components/StockTickerBanner.jsx` → 50-ticker financial tape (live Finnhub API or fallback).

#### Public Pages (`pages/`)
- `home/HomePage.jsx` → Composes `Hero`, `AboutSection`, `StrategicDomainsAccordion`, `CallToAction`.
  - `home/Hero.jsx` → 3D mouse-tracking headline, embers canvas, Three.js `RadarVisual.jsx`.
  - `home/AboutSection.jsx` → `AboutCharterWindow.jsx` (Manifesto + 3 tenets) + `AboutMachineWindow.jsx` (4 proof-of-work metrics).
  - `home/StrategicDomainsAccordion.jsx` → 7 3D rotating spindle cylinders + unrolled parchment codex.
  - `home/PillarsGrid.jsx` → Unmounted legacy pillar grid (preserved for test contracts).
  - `home/PillarDetailModal.jsx` → Detail modal.
- `cases/CasesPage.jsx` → Case study archive (`CaseStudies.jsx`) + quantitative case simulator (`CaseSimulator.jsx`).
  - Standalone retainers: `FrameworkExplorer.jsx`, `ImpactMetrics.jsx`.
- `members/MembersPage.jsx` → Real published member directory, practice wings, `FicShowcase.jsx`, `MemberCard.jsx`.
- `connect/ConnectPage.jsx` → Persisted inquiry form with consent, Turnstile, honeypot, and outbox delivery.
- `not-found/NotFoundPage.jsx` → Public 404 screen.

---

### Feature: Member Website (`apps/web/src/features/member-website/`)
Houses both CMS Administration (`/admin`) and Tasks Workspace (`/tasks`) with a unified 3-hue design system.

#### Shared Layout, Hooks & Theming
- `layout/MemberShell.jsx` → Top-level authenticated flex shell.
- `layout/MemberSidebar.jsx` → Scoped left navigation rail with KCF logo and notification pills.
- `layout/MemberTopbar.jsx` → Box-less animated underline panel switcher ("Public website ↗", "Task workspace", "CMS admin"), breadcrumb, and theme toggle.
- `layout/MemberWorkspaceFrame.jsx` → Content container, error boundary, status/alert banners (`role="status"`, `role="alert"`).
- `layout/MemberAuthGate.jsx` → `MemberSignInCard`, `MemberCheckingCard`, `MemberSessionErrorCard`.
- `hooks/useMemberAuthActions.js` → Centralized async `workspace.run(...)`, busy lock, feedback messages.
- `hooks/useWorkspaceTheme.js` → Reads/writes `localStorage` (`kcf_workspace_theme`), syncs cross-tab, injects `.theme-light` / `.theme-dark` and `data-theme`.
- `lib/csv.js` → Shared `downloadCsv(content, filename)` Blob utility.
- `styles/palette.css` → 3-hue token discipline (`--member-*`, with `--admin-*` and `--tasks-*` aliases). Mandatory: All components must support both Light and Dark themes using `--member-*` variables. Never hardcode dark-only `zinc-950`/`zinc-900` styles.
- `styles/shell.css` → Shared sidebar, topbar, frame layouts, inputs, and semantic forms.
- `styles/components.css` → Shared button animations, redirect links, theme toggle morph, dialogs, badges.

#### Three-Tier Component Hierarchy
1. **Tier 1 — Cross-Panel Root (`components/`)**:
   - `Button.jsx` (`Button`, `ButtonLink` with variants: `default`, `primary`, `secondary`, `danger`, sizes `sm`, `lg`).
   - `RedirectLink.jsx` (variants: `accent`, `ink`, `row`, `pill`, animated arrow transform).
   - `StatCard.jsx` (supports `<Link>` cards in Admin and `<article>` cards in Tasks with `attention` / `danger`).
   - `Badge.jsx`, `EmptyState.jsx`, `FilterPills.jsx`, `LoadingState.jsx`, `ModalDialog.jsx`, `PageHeading.jsx`, `Pagination.jsx`, `PanelHeading.jsx`, `SearchField.jsx`, `StatusFilter.jsx`, `WorkspaceThemeToggle.jsx` (SVG mask crescent-to-sun morph).
2. **Tier 2 — Admin Shared (`admin/components/`)**:
   - `AdminToolbar.jsx` (filter bar with count pill and actions slot).
   - `DashboardPanel.jsx` (standardized section card with title, action slot, caption, and footer link).
   - `KeyValueList.jsx` (`<dl>` list for published settings/metrics).
   - `AdminAvatar.jsx` (decorative initials avatar).
3. **Tier 3 — Tasks Shared (`tasks/components/`)**:
   - `TaskCard.jsx` (`<li className="tasks-card">` layout with top badges and points box).
   - `AllocationModeBadge.jsx` (instant vs evaluatory policy pills).
   - `AssigneePicker.jsx` (multi-select member picker with search filter).
   - `InstantAllocationSwitch.jsx` (checkbox switch with hint text above input).
   - `LedgerItem.jsx` (list item for point ledger entries and alert follow-ups).
   - `PointsPill.jsx` (points badge with negative/positive signing).
   - `ProofLinkPills.jsx` (external HTTPS deliverable links).
   - `SubmissionPreview.jsx` (collapsible submitted notes & proof attachments).

#### Admin Sub-Folder (`admin/`)
- `AdminApp.jsx` → Admin composition root (`useAdminWorkspace`, route mapping, `safeAdminReturnTo`).
- `config/navigation.js` → Sidebar navigation items for `editor` vs `owner`.
- `config/routes.js` → Route path helpers and return target validators.
- `hooks/useAdminWorkspace.js` → Session check (`GET /api/v1/admin/me`), tab routing, leave guards, auto-redirect to `/tasks/overview` on `403` with active member session.
- `routes/AdminRoutes.jsx` → Renders active tab component.
- `pages/` (each page folder holds private subcomponents):
  - `dashboard/` → `DashboardPage.jsx`, `DashboardIntro.jsx`, `DashboardStats.jsx`, `DraftsPanel.jsx`, `CollectionsPanel.jsx`, `RecentPublicationsPanel.jsx`, `QuickActionsPanel.jsx`, `PublishedSettingsPanel.jsx`, `DeliveriesPanel.jsx`.
  - `settings/` → `SettingsPage.jsx`, `SettingsNavigation.jsx`, `SettingsEntryEditor.jsx`, `SettingsEntryForm.jsx`, `SettingsCollection.jsx`, `SettingsCollectionToolbar.jsx`, `SettingsCollectionEntry.jsx`, `SettingsRevisionHistory.jsx`, `forms/` (`EventSettingsForm.jsx`, `SocialSettingsForm.jsx`, `FooterSettingsForm.jsx`, `TickerSettingsForm.jsx`, `RadarEntryForm.jsx`). Houses 5 settings entities (`event`, `social`, `footer`, `ticker`, `radar`). Features smooth sliding checkbox switch matching Ticker tab on Join the Event, zero text overlap on URL input.
  - `content/` → `ContentPage.jsx`, `ContentNavigation.jsx`, `ContentCollection.jsx` (Dedicated FIC top card locked with compact `"FIC"` badge and immutable styling, Executive Board, Practice Wings sorted strictly by Display Order `order` within each rank bracket, collapsible Alumni directory; archiving an entry unpublishes it from the live site and moves it to the Archived tab; deleting moves to Deleted tab, only delete in Deleted tab permanently erases), `ContentEntryEditor.jsx` (top non-editable slug bar), `ContentEntryForm.jsx`, `forms/` (`MemberEntryForm.jsx`, `TeamEntryForm.jsx`, `CaseEntryForm.jsx`, `SimulatorEntryForm.jsx`), `ContentRevisionHistory.jsx`, `fields/` (`InlineMediaUpload.jsx`, `ArrayContentField.jsx`, `ScalarContentField.jsx`). Houses exclusively 4 collection entities (`members`, `teams`, `cases`, `simulators`). Note: Standalone `/admin/media` page is removed in favor of inline photo uploads. Top floating Apple-style pill (`AppleToast.jsx`, `toast.js`) with `Dismiss` action provides authoritative action feedback using 3-hue semantic tokens.
  - `inquiries/` → `InquiriesPage.jsx`, `InquiryCard.jsx`.
  - `administrators/` → `AdministratorsPage.jsx`, `AdministratorCard.jsx`, `InvitationForm.jsx`, `InvitationCard.jsx`.
  - `activity/` → `ActivityPage.jsx`, `ActivityEvent.jsx`.
  - `jobs/` → `JobsPage.jsx`, `JobCard.jsx`.

#### Tasks Sub-Folder (`tasks/`)
- `TasksApp.jsx` → Tasks workspace root (`useTasksWorkspace`, sub-route tabs).
- `config/navigation.js`, `config/routes.js` → Tasks sidebar items (`actionNeeded`, `pendingEvaluationCount`), route constants.
- `hooks/useTasksWorkspace.js` → Hydrates `GET /api/v1/tasks/me` (actor, IST current month, points, urgent deliverables, notification counts).
- `utils/formatters.js` → IST datetime (`Asia/Kolkata`), IST month labels (`formatIstMonthLabel`), duration formatters, badge tone mapping.
- `pages/` (decomposed single-responsibility subcomponents):
  - `overview/` → `OverviewPage.jsx` (97 lines) + `OverviewStatsGrid.jsx`, `UrgentDeliverablesPanel.jsx`, `PointsHistoryModal.jsx`.
  - `my-tasks/` → `MyTasksPage.jsx` (139 lines) + `AssignmentCard.jsx`, `SubmitDeliverableModal.jsx`.
  - `reviews/` → `ReviewsPage.jsx` (129 lines) + `EvaluationCard.jsx` (creator & owner queue).
  - `manage/` → `ManageTasksPage.jsx` (160 lines) + `CreateTaskForm.jsx`, `ManagedTaskCard.jsx`, `TaskAssigneesModal.jsx`, `EditTaskModal.jsx`.
  - `reports/` → `ReportsPage.jsx` (183 lines) + `ReportKpiGrid.jsx`, `ReportAlertsSection.jsx`, `MemberReliabilityTable.jsx`, `MemberDrilldownModal.jsx`, `PointAdjustmentModal.jsx`.

---

## 3. Backend Application (`apps/api/`)

### Runtime Entrypoints & Adapters
- `src/worker.ts` → Cloudflare Workers `fetch` handler + scheduled cron handler.
- `src/app.ts` → Runtime-neutral Hono app composition using standard Web Request/Response.
- `src/app.node.ts` → Node HTTP adapter bridge for local dev & testing.
- `src/index.ts` → Node server entrypoint (`@hono/node-server`, lifecycle listeners).
- `src/uow.ts` → `UnitOfWork` & `TransactionalScope` pattern. Decouples routes/services completely from Drizzle/pg drivers.

### HTTP Routing & Shared Middleware
- `src/http/public.router.ts` → Mounts public routes under `/api/v1/public/*`.
- `src/http/admin.router.ts` → Mounts admin routes under `/api/v1/admin/*`.
- `src/http/middleware.ts` → Security headers, exact-origin validation, request ID injection.
- `src/http/responses.ts` → Standard JSON envelopes, CSV attachments (`csvAttachment`).

### Database & Persistence (`src/db/`)
- `src/db/schema.ts` → Drizzle schema definitions (PostgreSQL):
  - Better Auth tables: `user`, `session`, `account`, `verification`.
  - Domain tables: `content_entries`, `content_revisions`, `media_assets`, `inquiries`, `audit_log`, `jobs`, `rate_limits`, `tasks`, `task_assignments`, `point_ledger`.
- `src/db/client.ts` → PostgreSQL client creation (Hyperdrive connection string in worker; pg Pool in Node).
- `src/db/ports.ts` → Repository interfaces.
- `db/migrations/` → Committed SQL migrations (0000 through 0005).

### Domain Modules (`src/modules/`)
Each module follows strict `<name>.routes.ts`, `<name>.service.ts`, `<name>.repository.ts`:
- `auth/` → Better Auth integration, Google OAuth social sign-in, authorization guards (`requireOwner`, `requireEditor`, `requireTaskAssigner`, `requireTaskEvaluator`).
- `settings/` → Global site configurations, legal statements, social links, ticker parameters, and 3D globe operational hotspots (mounted at `/api/v1/admin/settings/*`).
- `content/` → Versioned drafts, optimistic concurrency checks, atomic publishing, rollback, archiving (unpublishes live revision and moves entry to Archived tab), two-stage deletion (soft-delete to Deleted tab + permanent DB delete from Deleted tab, with restore option). Scoped to the 4 collection types (`member`, `team`, `case-study`, `simulator-case`).
- `dashboard/` → Summary aggregations (counts, drafts, recent publications, job statuses).
- `health/` → `/health/live` (runtime alive) and `/health/ready` (PostgreSQL ping).
- `inquiries/` → Persisted contact submissions, deduplication, status updates, CSV export.
- `jobs/` → Durable transactional outbox processor (`jobs.handlers.ts`, cron processing, lease recovery with `FOR UPDATE SKIP LOCKED`).
- `media/` → Signed Cloudinary upload signatures, provider completion verification, alt-text validation, deletion guards.
- `administrators/` → Invitation lifecycle (create, reissue, revoke), user role adjustments (`owner` / `editor`).
- `audit/` → Immutable audit trail events.
- `simulators/` → Server-side evaluation of decision trees (correct answers never exposed in public GET).
- `tasks/` → Task assignment, instant vs evaluatory completion, review queue, IST monthly performance reporting, ledger adjustments:
  - `tasks.routes.ts` → 15 task endpoints mounted under `/api/v1/tasks/*`.
  - `tasks.service.ts` → Business logic for tasks, assignments, evaluations, and points.
  - `tasks.reports.service.ts` → Monthly KPI calculations, operational alerts, drilldowns, CSV export.
  - `tasks.repository.ts` → Drizzle queries and aggregations.
- `ticker/` → Finnhub market data integration with market hours detection (`market-hours.ts`).

### External Integrations (`src/integrations/`)
- `cloudinary.ts` → Cloudinary API signature generation & asset deletion.
- `gmail.ts` → Gmail REST API OAuth sender for outbox email delivery.
- `market-data.ts` → Finnhub stock quotes fetching with fallback caching.
- `turnstile.ts` → Cloudflare Turnstile token validation.

---

## 4. Shared Contracts (`packages/contracts/`)

- `src/content.contracts.ts` → Zod schemas for all 11 content types (`site-settings`, `page`, `home`, `pillar`, etc.).
- `src/inquiries.contracts.ts` → Inquiry input validation, status enums.
- `src/media.contracts.ts` → Media signing requests, asset schemas.
- `src/roles.contracts.ts` → Role schemas (`owner`, `editor`, `member`).
- `src/tasks.contracts.ts` → Task creation, submissions, evaluations, points adjustment schemas.
- `src/errors.ts` → Canonical `HttpError` class with status codes.
- `src/primitives.ts` → String length validators, URL parsers, sanitized text.

---

## 5. Deployment & Scripts

### Scripts
- `apps/web/scripts/prepare-content.mjs` → Generates initial content snapshot before builds.
- `apps/web/scripts/generate-static-routes.mjs` → Prerenders static HTML, canonical SEO tags, sitemap, 404.
- `apps/web/scripts/deploy-preview.mjs` → Builds and deploys frontend to Cloudflare Worker `kcf-website-preview` (`workers.dev`).
- `apps/web/scripts/test-web-worker-runtime.mjs` → Validates built assets in local workerd.
- `apps/api/scripts/migrate.ts` → Direct database migration runner.
- `apps/api/scripts/seed.ts` → Idempotent initial seed data.
- `apps/api/scripts/demo.ts` → Safe localhost demonstration fixtures.
- `apps/api/scripts/invite.ts` → CLI tool to issue owner/editor invitations.

### Wrangler Environments
- `apps/web/wrangler.jsonc` → Production Worker `kcf-website` (`kcfkiit.in`) + `env.preview` (`kcf-website-preview`).
- `apps/api/wrangler.jsonc` → Production API Worker `kcf-api` (`api.kcfkiit.in`) with Hyperdrive binding & Cron triggers.

---

## 6. Testing Strategy Matrix (`tests/`)

- `npm run lint` → Oxlint across all workspaces (`.oxlintrc.json`).
- `npm run typecheck` → TypeScript check across all packages (`tsc --noEmit`).
- `npm test` → Node test runner executing:
  - `tests/dom-contract.test.js` → SSR render tests, DOM structure, 3-tier component contracts, ARIA references.
  - `tests/content-sections.test.js` → Content schema and draft/publish isolation invariants.
  - `tests/admin-routing.test.js` → Safe OAuth return targets, session error recovery.
  - `tests/tasks-contracts-and-routing.test.js` → IST period calculations, task validation, isolation rules.
  - `tests/globe-stand.test.js`, `tests/radar-layout.test.js` → 3D geometry and bearing contact tests.
  - `tests/seo-files.test.js`, `tests/build/static.test.js` → Prerendered static assets, sitemap, crawler headers.
  - `tests/backend*.test.ts` → Live PostgreSQL integration tests (creates/drops isolated `kcf_test_*` DBs).
- `npm run test:e2e` → Playwright browser tests (`tests/e2e/admin.spec.ts`, `tests/e2e/tasks.spec.ts`).
