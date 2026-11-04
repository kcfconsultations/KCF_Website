# Codex Memory Map

Updated from working source on 2026-11-04. Read this with `README.md` and `docs/`;
repository files are the shared project context, not a transcript of CLI sessions.

## Collaboration preference

- Keep this project memory map and relevant docs current whenever implementation,
  ownership, deployment, or operational behavior changes. This repository-scoped
  note is the durable context available to future agents working on this project.

## Project shape

- Node 24 npm workspaces:
  - `apps/web`: React 19/Vite frontend (`cacheDir: ../../.cache/vite`), static SEO
    route generator, preview deploy script, and Web Worker runtime check in
    `apps/web/scripts/`.
  - `apps/api`: Hono v4 TypeScript API on Cloudflare Workers (`src/worker.ts`) and
    local Node (`src/app.node.ts` / `src/index.ts`), owning Drizzle ORM schema and
    PostgreSQL/Hyperdrive session adapters (`src/db/`), SQL migrations
    (`db/migrations/`), Drizzle config (`drizzle.config.ts`), and operational/Worker
    CLI scripts (`scripts/`).
  - `packages/contracts` (`@kcf/contracts`): Domain-modularized Zod schemas
    (`content.contracts.ts`, `inquiries.contracts.ts`, `media.contracts.ts`,
    `roles.contracts.ts`, `tasks.contracts.ts`, `primitives.ts`) and canonical
    `HttpError` (`errors.ts`), shared cleanly across frontend, backend, scripts, and
    tests.
  - `compose.yaml`: Self-contained local PostgreSQL 17 service at repository root.
- Routes: `/`, `/cases`, `/members`, `/connect`, `/admin/*`, and `/tasks/*` (member &
  evaluator task workspace).
- `apps/api` follows a strict 3-tier modular architecture:
  - `src/http/*.router.ts` (`public.router.ts`, `admin.router.ts`), `middleware.ts`, `responses.ts`.
  - `src/uow.ts` (`UnitOfWork` + `TransactionalScope`) decouples all routes and services
    from database drivers; `*.routes.ts` and `*.service.ts` never import `pg`, `drizzle-orm`,
    or raw SQL.
  - Every module in `src/modules/<module>/` uses uniform `<module>.routes.ts`,
    `<module>.service.ts`, and `<module>.repository.ts` (Drizzle ORM) naming.
  - External transports live in `src/integrations/` (`cloudinary.ts`, `gmail.ts`,
    `market-data.ts`, `turnstile.ts`).
- Versioned PostgreSQL CMS is authoritative. Public business content comes from
  `ContentProvider.jsx`; checked-in `published-seed.json` is a redacted outage fallback.
- Intro sequence remains `loading_rupee` → `logo_fade` → `interactive`. It is a timed
  animation, not measured network loading. Preserve callbacks/timer cleanup.
- `EventAction` centrally enforces `site-settings.eventCta` and fails closed on API
  outages. Disabled event anchors must be absent, including mobile and dialogs.

## Active component map

- Shared: `Navbar`, `Footer`, `ModalDialog`, `ContentProvider`.
- Home: `HomePage` → `Hero` (`CatalystEmberCanvas`, 3D interactive cursor-tracking spotlight headline, `RadarVisual`), `AboutSection` (`AboutCharterWindow` [Founding Thesis + 3 Tenets], `AboutMachineWindow` [4 Proof-of-Work Metrics + 2 Advisory Wings]), `StrategicDomainsAccordion` (3D Rotating Spindle Cylinders & unrolled parchment codex across 7 capabilities, zero sequential numbering), and `CallToAction`. All major sections use `SectionTitleUnderline` and `useScrollReveal`. `KineticKcfMarquee` and `PillarsGrid` are unmounted.
- Cases: `CasesPage` simulator/archive and `StockTickerBanner`. Correct answers stay
  in private DB revisions; evaluate against the current published revision API.
- Members: real published profiles with leadership showcase, domain practice wings, and empty state.
- Connect: persisted inquiry form with Turnstile, consent, deduplication and outbox.
- Admin: light, minimalist Google-only invited owner/editor workspace. The scoped
  `admin.css` theme uses a white navigation rail, neutral canvas and burgundy accent.
  `AdminApp` owns routing/session/feedback; `AdminPanels` contains media, inbox,
  access, activity and job views; `AdminUI` and `admin-format` share primitives.
  Overview, all five content collections, shared settings and sign-in use the same
  responsive design.
- Tasks Workspace (`/tasks/*`): Google-authenticated workspace for `owner`, `editor`,
  and `member` roles with instant vs evaluatory point allocation, IST monthly
  attribution (`point_ledger`), creator/owner review privacy, bulk invitations,
  and formula-safe monthly CSV exports.
- Content search matches title/slug while keeping open editors visible. Archive,
  delete, attribution and unsaved-work protections remain unchanged. Revision
  payload JSON is secondary disclosure under immutable history. Media references
  are readable lists; inbox/activity search explicitly covers the current page.
  Job status filters cover the loaded recent jobs, not all historical deliveries.
  Media/inquiry deletion and invitation revocation ask for confirmation; access
  updates explain session invalidation.
- `RadarVisual` contains the current dynamic Three.js globe, hover hotspots and tilt;
  `/world-map.png` is its texture. Preserve scene disposal, pointer handling and
  existing visual work when editing semantics. `/kcf-logo.png` is the shared brand asset.
- The hero monogram's C is `apps/web/public/globe-stand.png`. `apps/web/src/features/public-site/lib/globeStandGeometry.js`
  calibrates its two bearing contacts, crop, globe center/radius and orthographic camera.
  Keep the axle fixed; drag/wheel/autospin rotate only around it.

## Markup contract

- Use native semantic HTML. `data-component` identifies boundaries; `data-part`
  identifies useful local regions; `data-page` and domain attributes identify content.
- IDs are for anchors and ARIA relationships, not every layout div. Preserve `about`,
  `focus`, and `main-content`. Details: `docs/ui-conventions.md`.
- Navigation is named `nav` landmarks; internal destinations are crawlable
  `Link`/`NavLink` anchors and active links use `aria-current`.
- Pillars use articles with native full-card buttons. Answers are native buttons;
  disabled decision state has a scoring guard as well as `aria-disabled`.
- Use shared `ModalDialog` (native `dialog` portal, Escape, browser focus containment,
  focus return, scroll lock). Modal content uses `data-part="panel"`.
- Main receives focus on page changes; simulator question/result receives focus when
  advancing. Do not remove visible focus styling or the skip link.

## Inactive/legacy and product caveats

- `CaseStudies`, `CaseSimulator`, `FrameworkExplorer`, `ImpactMetrics` are retained
  standalone components, not current App content. Their datasets differ.
- `.agents/input/` holds ignored historical backups/designs, not authoritative source.
- Newsletter and the old ContactModal are removed. Inquiries are real and persisted.
- Unsupported seeded claims are marked `needsReview`; no member profiles are invented.

## Hosting and API

- Production runs on two Cloudflare Workers (`kcf-website` static assets Worker +
  `kcf-api` Hono Worker with Cron Triggers) connected to Neon PostgreSQL via
  Cloudflare Hyperdrive.
  Cloudinary handles signed raster uploads; Gmail API sends transactional emails.
  `GOOGLE_CLIENT_ID`/`SECRET` remain workspace sign-in credentials; separate
  `GMAIL_CLIENT_ID`/`SECRET`/`REFRESH_TOKEN`/`SENDER_EMAIL` configure the sender.
  `INQUIRY_NOTIFICATION_EMAIL` optionally overrides the inquiry notification inbox
  per environment; blank falls back to published Connect page recipients.
  `ADMIN_APP_URL` must point to an allowed frontend origin's `/admin` route.
  Invitations (including bootstrap) and connection/task notifications use the outbox.
  Reissuing invitations rotates the invitation ID to suppress old queued mail.
- Local: `docker compose up -d`, `npm run db:migrate`, `npm run db:seed`, `npm run dev:all`.
  Vite 5173 proxies `/api` to API 3001. Bootstrap owner through `admin:invite` after
  configuring Google. No development auth bypass. Live provider credentials are not committed.
- Runtime publications are atomic, optimistic-version checked and audited.
  Migration 0004 adds shared archives and owner-only retained-history deletion
  for Members, Teams, Case studies, Simulator cases and Radar hotspots; Migration 0005
  adds tasks, task assignments, and the private point ledger.
- Only `/admin` and `/admin/*` rewrite to `admin.html`, and `/tasks` and `/tasks/*`
  rewrite to `tasks.html`. Keep real unknown-public-route 404.
- Read `docs/deployment.md` and `.env.example` for all credentials, setup, backup,
  retention and launch requirements.

## Validation and maintenance

- Run `lint`, `typecheck`, `npm test`, `test:worker-runtime`, `build:workers`, `test:build`,
  `test:web-worker-runtime`, and `test:e2e`. PostgreSQL integration tests create/drop
  isolated `kcf_test_*` databases; never use production for tests.
- Do not run `build` concurrently with `test:e2e`: its regenerated content cache is
  watched by Vite and can cause full-page reloads during browser interactions.
- 78 unit/integration/DOM/geometry/HTTP tests pass in `npm test`, alongside Worker
  runtime, static build, and Playwright browser checks.
- Optional `npm run db:demo` seeds clearly labelled fictional local fixtures across
  content, members/teams, revision history, inquiries, media, tasks, and an expired invite.
  It is idempotent and localhost-only. Never promote demo data to production.
- Update this map and relevant docs whenever composition, data ownership, deployment
  or DOM contracts change. Check `git status` and preserve unrelated working edits.
