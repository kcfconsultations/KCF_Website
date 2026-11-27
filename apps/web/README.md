# Web application

`apps/web` contains the React/Vite **public website** (`features/public-website`)
and the invitation-only **member website** (`features/member-website`), which
houses both the **CMS administration panel** (`/admin`) and the **member &
coordinator task workspace** (`/tasks`). They share one browser application and
deployment while preserving strict feature boundaries and isolated state.

Server authorization, trusted provider access, and database work belong in
`apps/api`; placing code in `member-website` does not make browser code private.

## Entry points and routing

| File | Responsibility |
| --- | --- |
| `index.html` | Vite HTML entry |
| `src/main.jsx` | React mount and browser router |
| `src/app/App.jsx` | Route-level split between `PublicSite`, `AdminApp`, and `TasksApp` |
| `src/app/AppProviders.jsx` | Attach `ContentProvider` strictly to public routes |
| `src/app/routes.js` | Shared route classification (`public` vs `/admin` vs `/tasks`) |
| `src/features/public-website/PublicSite.jsx` | Public layout and internal page selection |
| `src/features/member-website/admin/AdminApp.jsx` | CMS administration composition root (`owner` / `editor`) |
| `src/features/member-website/tasks/TasksApp.jsx` | Member & coordinator task workspace root (`member` / `editor` / `owner`) |

The browser keeps public URLs stable. `/members` currently selects the Coming
Soon page internally without redirecting. The dormant member page and API remain
available for later activation.

## Structure & three-tier `member-website` hierarchy

```text
src/
  app/
  features/
    public-website/
      PublicSite.jsx
      assets/
      components/
      config/
      content/
      hooks/
      lib/
      pages/
      routes/
    member-website/
      components/          # Tier 1: Cross-panel UI primitives (Button, RedirectLink, Badge, StatCard, ModalDialog, WorkspaceThemeToggle, ...)
      hooks/               # Shared auth & theme hooks (useMemberAuthActions, useWorkspaceTheme)
      layout/              # Shared authenticated shell (MemberShell, MemberSidebar, MemberTopbar, MemberWorkspaceFrame, MemberAuthGate)
      lib/                 # Cross-panel helpers (csv.js)
      styles/              # Unified 3-hue palette, shell, and shared component styles (palette.css, shell.css, components.css)
      admin/
        AdminApp.jsx
        components/        # Tier 2: Admin-only shared components (AdminToolbar, DashboardPanel, KeyValueList, AdminAvatar)
        config/
        hooks/
        lib/
        pages/             # Page orchestrators + page-private components
        routes/
        styles/
      tasks/
        TasksApp.jsx
        components/        # Tier 3: Tasks-only shared components (TaskCard, AllocationModeBadge, AssigneePicker, LedgerItem, PointsPill, ...)
        config/
        hooks/
        pages/             # Lean page orchestrators + focused page-private subcomponents
        styles/
        utils/
  shared/
    api/                   # Cross-application fetch wrapper (/api/v1/*)
    components/            # Turnstile widget shared by public Connect and member login
  styles/
    global.css
```

The ownership rule is:

```text
app -> features/{public-website, member-website/{admin, tasks}} -> shared
```

- `app` connects application-wide routing and provider boundaries.
- `features/public-website` owns visitor screens, public content state, SEO, and
  quantitative showcase presentation.
- `features/member-website` owns the unified authenticated shell, theme tokens,
  and cross-panel UI primitives shared by `/admin` and `/tasks`.
- `features/member-website/admin` and `features/member-website/tasks` own their
  respective domain state, panel-level reusable components, and page trees
  without importing each other's internals.
- `shared` is used only when both `public-website` and `member-website`
  genuinely need the same technical primitive (`api/client.js`, `Turnstile.jsx`).
- `public/` is different from `features/public-website`: it contains static
  assets served directly by URL, while the feature directory contains React
  source.

## Data flow

### 1. Public content flow (`public-website`)

`AppProviders` excludes `/admin` from `ContentProvider`; `/tasks` currently
mounts it and may poll the public snapshot. The public site boots from
a validated generated snapshot (`prepare-content.mjs`), requests fresh
`/api/v1/public/site` data at runtime, and refreshes on interval and window
focus while retaining the last valid snapshot across transient network failures.

Security-sensitive actions fail closed:

- a disabled or unverified event action does not render;
- inquiry submission reports API failure;
- simulator answers require server evaluation; and
- public payloads never contain answer keys or private recipients.

Static route generation produces route-specific HTML, canonical metadata,
sitemap output, and a real 404, plus non-indexable shells for `/admin/login`,
`/tasks/login`, and registered workspace sections.

### 2. Member workspace & session flow (`member-website`)

Both `AdminApp` and `TasksApp` compose the shared `MemberShell`
(`MemberSidebar` + `MemberTopbar`), `MemberAuthGate`, and `MemberWorkspaceFrame`:

1. **Session bootstrap & role routing**:
   - `useAdminWorkspace` calls `GET /api/v1/admin/me`. If an authenticated club
     `member` visits `/admin/*` and receives `403`, `useAdminWorkspace` probes
     `GET /api/v1/tasks/me` and redirects `member` accounts cleanly to
     `/tasks/overview`.
   - `useTaskWorkspace` calls `GET /api/v1/tasks/me` to hydrate the actor,
     current `Asia/Kolkata` (`IST`) period month, monthly/lifetime points,
     urgent deliverables, and sidebar badge counts (`actionNeeded`,
     `pendingEvaluationCount`).
2. **Action execution & polite feedback**:
   - Both workspace hooks delegate mutations and sign-in/sign-out flows through
     `useMemberAuthActions` (`workspace.run(...)`), centralizing busy states,
     shared success/error toasts. Data-load failures also show a persistent
     in-page message so missing data is not mistaken for an empty list.
   - In `TasksApp`, mutations specifying `refreshSummary = true` automatically
     re-fetch `/api/v1/tasks/me` so sidebar counters and point totals stay
     synchronized with page-level lists.
3. **Theme state synchronization**:
   - `useWorkspaceTheme` persists `.theme-light` / `.theme-dark` (`kcf_workspace_theme`)
     across `/admin` and `/tasks` via `localStorage` and custom intra-tab events,
     driven by the animated SVG morph switch in `WorkspaceThemeToggle.jsx`.

## Public homepage architecture & components

The public landing page (`HomePage.jsx`, `data-page="home"`) is structured as a high-performance quantitative strategy showcase. It composes four primary feature windows in an authoritative dark theme (`#070709`, `#0c0c11`):

```text
HomePage
├── Hero (CatalystEmberCanvas + shared public typography + RadarVisual)
├── AboutPath (pinned constellation → circuit story; complete static reduced-motion mode)
├── WorkingTable (seven interactive desk artifacts + domain detail panel)
└── CallToAction (Conviction Closing Card + TitleUnderline)
```

### 1. Hero & Interactive Visuals (`Hero.jsx`)
- **Public typography**: Home, Cases, Members, Connect, navigation, footer, and not-found use `public-website/styles/public-typography.css`, scoped to `.public-site`. IBM Plex Sans supplies medium-weight headings; Source Sans 3 supplies body text, navigation, labels, and controls. JetBrains Mono remains for technical data and code. Ordinary headings stay neutral and stable. The Home and Cases hero headlines are explicit exceptions: their local hero CSS applies platinum/cardinal metallic lettering; mouse movement shifts the reflection and applies a small perspective tilt. Reduced motion and touch devices retain the static finish.
- **Catalyst Ember Canvas (`CatalystEmberCanvas.jsx`)**: Renders 65 kinetic embers with sinusoidal drift, thermal cursor attraction, proximity scarlet synapses, and spark burst emission on mouse movement and clicks.
- **Interactive 3D Radar (`RadarVisual.jsx`)**: Three.js globe calibrated to the physical globe stand (`globe-stand.png`), featuring orthographic camera alignment, drag/spin physics, and interactive marker hotspots.

### 2. About Path (`home/about-path/`)
- Local copy, seven semantic stops, a pure timeline/geometry layer and a native scroll engine explain consulting through a constellation-to-circuit journey. Four method branches merge; four KCF tracks converge into the final ring (or route via the single main trace on mobile `< 768px`).
- React renders layout; cached SVG samples and imperative painting drive reversible scroll frames. SSR and reduced motion expose the complete static document. Uses shared `TitleUnderline` on `"Consulting, decoded."`, `"So… what is consulting?"`, and `"How a consultant thinks"`, and `CatalystEmberCanvas` for background embers.
- The final stop links to `Meet the team` (`/members`) using Navbar's enabled-page filter.
- The original AboutSection, AboutCharterWindow and AboutMachineWindow are retained unmounted for rollback. See the folder README for wiring, tuning and the development-only `?apdebug=1` HUD.

### 3. Strategic Domains Working Table (`home/working-table/`)
- `WorkingTable.jsx` owns selection, seven native object buttons, the readable domain index, and the detail panel. The Explore link opens `/connect`; the previous join callback is empty.
- `WorkArtifact.jsx` renders illustrative browser code, a press clipping, financial and marketing charts, a wireframe, a swatch fan, and an execution checklist with HTML/CSS/SVG. These are work studies, not live business metrics.
- `domains.js` preserves the seven existing domain descriptions and specialties. `working-table.css` scopes the desk layout, paper treatment, responsive inspector, and finite selection animations.
- Motion starts when the desk enters view and respects reduced motion. No external assets, provider calls, or animation dependencies are required.
- The previous `StrategicDomainsAccordion.jsx` remains available but is not mounted. Change the single import and component in `HomePage.jsx` to switch designs; see the isolated folder's README.

### 4. Public Heading Underlines (`TitleUnderline.jsx`)
Public section, page, and stop headings share the two-stage SVG signal underline (`TitleUnderline.jsx` + `title-underline.css`):
- **Lead Signal**: Solid cardinal circular anchor (`#DC2626`) + tapered cardinal bar.
- **Relay & Track**: Platinum-slate relay dot + continuous tapering slate rail.
- `SectionTitleUnderline.jsx` remains retained in `public-website/components/` without active callers.

### 5. Smooth Viewport Scroll-Reveal Engine (`useScrollReveal.js`)
- Viewport intersection tracking via native `IntersectionObserver` with an SSR/reduced-motion safe initial state to eliminate cascading re-render warnings.
- GPU-accelerated CSS transition utilities:
  - `.scroll-reveal`: 18px translateY rise with opacity fade-in.
  - `.scroll-reveal-left`: 24px translateX slide-in from the left.
  - `.scroll-reveal-scale`: Subtle scale-up from 0.96 to 1.0.
  - `.stagger-1` through `.stagger-7`: 60ms progressive stagger intervals.
- Automatic disabling of transitions when `@media (prefers-reduced-motion)` is active.

## Administration & task workspaces

### Administration (`features/member-website/admin/`)

Each administration screen owns its private components and request actions while
sharing panel-level helpers from `admin/components/` (`AdminToolbar`,
`DashboardPanel`, `KeyValueList`, `AdminAvatar`,
`AdminEntryActions`, `AdminRevisionHistory`):

```text
features/member-website/admin/pages/
  dashboard/       # DashboardPage + 7 DashboardPanel modules + DashboardStats (colored Saved draft list)
  content/         # Collection browser, savedEntry-anchored sorting/grouping, draft/publish editor
  settings/        # Site settings and ticker/radar editors (shared savedEntry + entry-state styling)
  inquiries/       # Search, status workflow, and CSV export
  administrators/  # Owner-only invitations and role management
  activity/        # Owner-only immutable audit log
  jobs/            # Owner-only durable outbox monitor & retry
```

Shared CMS entry state formatting and `data-entry-state` styling derive from
`admin/lib/entry-state.js`, labeling saved revisions `"Saved draft (unpublished)"`
and coloring every non-published state across collapsed, expanded, direct,
dashboard, and revision history views with tokens from `styles/palette.css`
while keeping normal `Published` entries neutral.

Media upload is an inline content field shared from `member-website/components/`,
`hooks/`, and `lib/`. There is no standalone media administration page.

### Task workspace (`features/member-website/tasks/`)

Each task workspace route uses a concise page orchestrator paired with focused
subcomponents in its page folder and domain primitives from `tasks/components/`:

```text
features/member-website/tasks/pages/
  overview/        # OverviewPage -> OverviewStatsGrid, UrgentDeliverablesPanel, PointsHistoryModal
  my-tasks/        # MyTasksPage -> AssignmentCard, SubmitDeliverableModal
  reviews/         # ReviewsPage -> EvaluationCard (owner & task-creator evaluation queue)
  manage/          # ManageTasksPage -> CreateTaskForm, ManagedTaskCard, TaskAssigneesModal, EditTaskModal
  reports/         # ReportsPage -> ReportKpiGrid, ReportAlertsSection, MemberReliabilityTable, MemberDrilldownModal, PointAdjustmentModal
```

Client-side permission checks (`isOwner`, `canAssign`) improve navigation clarity
but never replace API authorization.

### Authentication routes

`/admin/login` and `/tasks/login` are the unauthenticated entry routes
(rendered via shared `MemberAuthGate.jsx`). `/admin` canonically resolves to
`/admin/dashboard` and `/tasks` resolves to `/tasks/overview`. Protected deep
links redirect to their panel's login route with an encoded `returnTo` query
value validated against registered same-origin paths (`safeAdminReturnTo` /
`safeTasksReturnTo`) before starting Google OAuth through Better Auth. A `401`
or `403` from the session check means signed out (or triggers member-to-tasks
redirect on `/admin`); network and server failures render `MemberSessionErrorCard`
with retry rather than losing the requested URL.

## File placement

| Question | Location |
| --- | --- |
| Does it compose the whole browser application? | `src/app` |
| Is it a complete public, admin, or task screen? | That panel's `pages/<screen>/` directory |
| Is it used only by one screen? | Beside that screen in `pages/<screen>/` |
| Is it shared across `/admin` and `/tasks`? | `features/member-website/{components,hooks,layout,lib,styles}` |
| Is it reused across multiple `/admin` screens only? | `features/member-website/admin/components` |
| Is it reused across multiple `/tasks` screens only? | `features/member-website/tasks/components` |
| Is it reused across multiple public screens only? | `features/public-website/components` |
| Is it truly used by both `public-website` and `member-website`? | `src/shared` |

Extract a component when it clarifies ownership, state isolation, or reuse across
screens.

## Adding or changing a screen

### Public

1. add the page under `features/public-website/pages`;
2. register its internal route selection in `PublicSite.jsx`;
3. update route metadata and static route generation when the URL is crawlable;
4. add or update contracts and API routes for server-owned data; and
5. test direct navigation, SEO, fallback behavior, mobile layout, and keyboard
   use.

### Administration

1. add `features/member-website/admin/pages/<feature>/<Feature>Page.jsx` with
   page-private subcomponents beside it;
2. register the route in `features/member-website/admin/routes/AdminRoutes.jsx`;
3. add navigation metadata in `features/member-website/admin/config/navigation.js`;
4. add the matching API capability and server authorization; and
5. test owner/editor behavior, loading, errors, mutations, and unsaved work.

### Tasks

1. add `features/member-website/tasks/pages/<feature>/<Feature>Page.jsx` as a
   lean data/modal orchestrator and keep form/card/dialog subcomponents beside
   it;
2. register the section in `features/member-website/tasks/TasksApp.jsx`,
   `config/navigation.js`, and `config/routes.js` (plus static fallback route
   generation in `apps/web/scripts/generate-static-routes.mjs`);
3. add or update schemas in `packages/contracts` and endpoints in
   `apps/api/src/modules/tasks/`; and
4. verify `member` / `editor` / `owner` access boundaries, IST month formatting,
   mobile layout, and DOM/Playwright contracts.

## Local commands

Run from the repository root:

```sh
npm run dev
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build:web
npm run test:build
npm run test:web-worker-runtime
npm run deploy:preview
```

The frontend is JavaScript/JSX. It is verified through lint, DOM/SEO tests, Vite
builds, generated-output checks, and Playwright. Run the build and browser suite
sequentially because both use the generated content snapshot.

## UI and accessibility

Follow [frontend UI conventions](../../docs/ui-conventions.md) and the
[unified color palette & theme architecture](../../docs/color-palette-architecture.md).
Use semantic HTML, visible focus, explicit `<label htmlFor>` / `id` pairings,
native `<dialog>` modals, stable role/name test locators, and reduced-motion
fallbacks.

## Related documentation

- [Architecture](../../docs/architecture.md)
- [Color palette & theme architecture](../../docs/color-palette-architecture.md)
- [HTTP API](../../docs/api.md)
- [Local development](../../docs/development.md)
- [Testing](../../docs/testing.md)
- [Deployment](../../docs/deployment.md)
