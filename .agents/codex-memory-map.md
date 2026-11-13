# Codex Memory Map

Updated from working source on 2026-11-13.
For the complete, file-by-file inventory and structural directory map, see [.agents/memory-map.md](memory-map.md).

## Collaboration preference

- Keep `.agents/memory-map.md`, this file, and relevant `docs/` current whenever implementation,
  ownership, deployment, or operational behavior changes. This repository-scoped
  note is the durable context available to future agents working on this project.

## Project shape

- Node 24 npm workspaces:
  - `apps/web`: React 19/Vite frontend (`cacheDir: ../../.cache/vite`), static SEO
    route generator, preview deploy script (`deploy:preview`), and Web Worker runtime check in
    `apps/web/scripts/`. Divided into `features/public-website/` and `features/member-website/`.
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
- Routes: `/`, `/cases`, `/members`, `/connect`, `/admin/*` (CMS administration), and `/tasks/*` (member &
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
- Legal identity, accreditation, and copyright notices are strictly static in React source (`Footer.jsx`, `Navbar.jsx`).
- The standard **Join the event** action CTA (`eventCta`, `EventAction`, `EventLabel`, `EventSlot`) is fully supported across CMS, public website, contracts, seed files, and DB. `Navbar.jsx` anchors primary nav links to the exact center using `absolute left-1/2 -translate-x-1/2` so the navigation never moves when the event CTA is toggled on or off.
- Global Apple-style notification pill (`AppleToast.jsx`, `toast.js`) floating at the top of the viewport in `MemberShell.jsx`, displaying status icons and messages for all save, publish, unpublish, restore, delete, and upload actions, featuring an elegant `Dismiss` micro-pill action button and auto-dismissing after a delay. Consumes strict semantic tokens (`--member-success-*`, `--member-danger-*`, `--member-surface-elevated`, `--member-line-strong`, `--member-ink`). In-editor duplicate static green status boxes have been replaced by this single authoritative top toast.

## Active component map

- Shared Layout: `Navbar`, `Footer`, `ModalDialog`, `ContentProvider` (for public); `MemberShell`, `MemberTopbar`, `MemberSidebar`, `MemberWorkspaceFrame`, `MemberAuthGate` (for member-website).
- Home: `HomePage` → `Hero` (`CatalystEmberCanvas`, 3D interactive cursor-tracking spotlight headline, `RadarVisual`), `AboutSection` (`AboutCharterWindow` [Founding Thesis + 3 Tenets], `AboutMachineWindow` [4 Proof-of-Work Metrics + 2 Advisory Wings]), `StrategicDomainsAccordion` (3D Rotating Spindle Cylinders & unrolled parchment codex across 7 capabilities, zero sequential numbering), and `CallToAction`. All major sections use `SectionTitleUnderline` and `useScrollReveal`. `KineticKcfMarquee` and `PillarsGrid` are unmounted.
- Cases: `CasesPage` simulator/archive and `StockTickerBanner`. Correct answers stay
  in private DB revisions; evaluate against the current published revision API.
- Members: real published profiles with leadership showcase, domain practice wings, and empty state.
- Connect: persisted inquiry form with Turnstile, consent, deduplication and outbox.
- Member Website Architecture:
  - Unified 3-Hue Token Discipline (`palette.css` using Cardinal Wine `#991B1B` / `#DC2626`, slate spectrum, obsidian/white canvas).
  - **Light & Dark Theme Parity (MANDATORY)**: All components across `features/member-website/` (admin CMS and task workspace, including `MemberEntryForm`, `ContentCollection`, `InlineMediaUpload`, and `ContentEntryEditor`) must strictly consume the 3-Hue tokens via CSS variables (`var(--member-canvas)`, `var(--member-surface)`, `var(--member-surface-elevated)`, `var(--member-ink)`, `var(--member-muted)`, `var(--member-subtle)`, `var(--member-line)`, `var(--member-line-strong)`, `var(--member-accent)`, `var(--member-tint)`, `var(--member-warn-*)`, `var(--member-danger-*)`). Never hardcode dark-only Tailwind classes (`bg-zinc-950`, `bg-zinc-900`, `border-zinc-800`, `text-zinc-200`, `text-white`) so that light and dark themes maintain pristine contrast and legibility.
  - **Member CMS & Settings Topology**:
    - `MemberEntryForm.jsx`: Dedicated admin form with top-bar non-editable slug `<name>-<joiningYear>`, 3:4 portrait upload, horizontal flex-wrap `SkillsTagField` with hover reorder chevrons and delete cross, compact 1-liner lists for projects and placements, in-memory practice wing dropdown (0 extra DB calls), KIIT email validation (`@kiit.ac.in`), strict max 2 links (`LinkedIn` & `GitHub`), `joiningYear` & `leavingYear`. Regular members have strictly 4 types: `Leadership`, `Senior Executive`, `Executive`, and `Alumni` (no random extra text). FIC (`fic`) is a special 5th type locked on the top card with immutability protection (cannot be changed to an ordinary member, and regular dropdown omits `fic`). Backend `content.service.ts` enforces transactional advisory lock concurrency returning 409 Conflict if a second FIC is attempted.
    - `InlineMediaUpload.jsx`: Inline Cloudinary photo signing (`/admin/media/sign`) and completion verification (`/admin/media/:id/complete`) directly inside member forms with Apple toast feedback; the standalone media library (`/admin/media`) is completely removed.
    - `ContentCollection.jsx`: Structured directory rendering single dedicated Faculty in Charge (FIC) card at the top, The Executive Board (displaying all `memberType === 'leadership'` members with President & VP ranked first), Domain Practice Wings with `senior-executive` and `executive` members, unassigned members, and collapsible Alumni directory. Legacy `faculty-advisory` team is deleted from database and code. Archiving an entry unpublishes it from the live website and moves it to the Archived tab. Deleting an active entry unpublishes it and moves it to the Deleted tab; deleting an entry from inside the Deleted tab permanently removes it from the database with cascade. Deleted entries can also be restored back to the active workspace by owners.
  - **CMS Topology Split: Site Settings vs. Content**:
    - **Site Settings** (`/admin/settings` & `/api/v1/admin/settings`):
      - Backend module: `apps/api/src/modules/settings/` (`settings.routes.ts`, `settings.service.ts`).
      - Frontend module: `apps/web/.../admin/pages/settings/` (`SettingsPage.jsx`, `SettingsNavigation.jsx`, `SettingsEntryEditor.jsx`, `SettingsCollection.jsx`).
      - Houses 5 settings entities under a unified navigation list (no Spatial/3D separation): `event` (Join the event CTA, `site-settings`), `social` (Social links, `site-settings`), `footer` (Dynamic contact rows, `site-settings`), `ticker` (Financial tape & tracked symbols, `ticker-config`), and `radar` (3D globe operational hotspots, `radar-hotspot`).
      - Remodeled dedicated forms in `settings/forms/`: `EventSettingsForm.jsx`, `SocialSettingsForm.jsx`, `FooterSettingsForm.jsx` (Footer Contact Rows only; legal attribution is static in React files), `TickerSettingsForm.jsx`, `RadarEntryForm.jsx`.
    - **Content** (`/admin/content` & `/api/v1/admin/content`):
      - Backend module: `apps/api/src/modules/content/` (`content.routes.ts`, `content.service.ts`, `content.repository.ts`).
      - Frontend module: `apps/web/.../admin/pages/content/` (`ContentPage.jsx`, `ContentNavigation.jsx`, `ContentEntryEditor.jsx`, `ContentCollection.jsx`).
      - Houses exclusively 4 collection entities: `members` (`member`), `teams` (`team`), `cases` (`case-study`), and `simulators` (`simulator-case`).
      - Remodeled dedicated forms in `content/forms/`: `MemberEntryForm.jsx`, `TeamEntryForm.jsx`, `CaseEntryForm.jsx`, `SimulatorEntryForm.jsx`.
    - Left sidebar (`MemberSidebar.jsx` via `navigation.js`):
      - `settings`: Icon `SlidersHorizontal`, navigates to `/admin/settings`.
      - `content`: Icon `FolderKanban`, navigates to `/admin/content`.
    - Universal Governance Rules across all forms:
      - Removed `featured` ("Featured showcase"), `enabledInWebsite` ("Enabled in published website"), and `needsReview` ("Needs review") from all contracts, forms, tables, and DB payloads.
      - Save draft button is dynamically deactivated when no change has been made (`disabled={locked || !changed}`) and activates immediately when changes are detected.
      - 2-stage deletion: Deleting an active entry moves it to the Deleted tab (unpublishing from the live site). Inside the Deleted tab, clicking delete permanently deletes it from the database (with cascade). Restoring from Deleted returns it to the active workspace as an unpublished draft.
  - Pure SVG mask theme-switch animation with clockwise ray cascade (`WorkspaceThemeToggle.jsx`).
  - Tier 1 Primitives (`member-website/components/`): `Button`, `RedirectLink`, `Badge`, `StatCard`, `ModalDialog`, `SearchField`, `FilterPills`, `Pagination`, `PageHeading`, `PanelHeading`, `LoadingState`, `EmptyState`.
  - Tier 2 Admin (`member-website/admin/components/`): `AdminToolbar`, `DashboardPanel`, `KeyValueList`, `AdminAvatar`.
  - Tier 3 Tasks (`member-website/tasks/components/`): `TaskCard`, `AllocationModeBadge`, `AssigneePicker`, `InstantAllocationSwitch`, `LedgerItem`, `PointsPill`, `ProofLinkPills`, `SubmissionPreview`.
- Decomposed Task Pages:
  - `overview/` → `OverviewPage.jsx`, `OverviewStatsGrid.jsx`, `UrgentDeliverablesPanel.jsx`, `PointsHistoryModal.jsx`.
  - `my-tasks/` → `MyTasksPage.jsx`, `AssignmentCard.jsx`, `SubmitDeliverableModal.jsx`.
  - `reviews/` → `ReviewsPage.jsx`, `EvaluationCard.jsx`.
  - `manage/` → `ManageTasksPage.jsx`, `CreateTaskForm.jsx`, `ManagedTaskCard.jsx`, `TaskAssigneesModal.jsx`, `EditTaskModal.jsx`.
  - `reports/` → `ReportsPage.jsx`, `ReportKpiGrid.jsx`, `ReportAlertsSection.jsx`, `MemberReliabilityTable.jsx`, `MemberDrilldownModal.jsx`, `PointAdjustmentModal.jsx`.
- Preview Deployment:
  - `npm run deploy:preview` builds and deploys to `kcf-website-preview` on `*.workers.dev` via `apps/web/scripts/deploy-preview.mjs`.
