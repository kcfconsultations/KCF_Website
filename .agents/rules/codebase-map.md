# KCF Consulting — Agent Instructions & Codebase Memory Map

This rule provides an immediate, token-efficient mental map of the entire codebase and its invariants without requiring file tree searches.
Detailed file-by-file reference is maintained in [.agents/memory-map.md](../memory-map.md).

---

## 1. Monorepo Structure & Boundaries

```text
kcf-consulting/
├── apps/
│   ├── web/               # React 19 + Vite frontend
│   │   ├── src/
│   │   │   ├── app/                    # Routing & global providers (App.jsx, AppProviders.jsx)
│   │   │   ├── features/
│   │   │   │   ├── public-website/     # Public site: Landing, cases, members, connect
│   │   │   │   └── member-website/     # Unified authenticated workspace:
│   │   │   │       ├── components/     # Tier 1: Shared cross-panel primitives (Button, RedirectLink, StatCard, Badge, ...)
│   │   │   │       ├── layout/         # Shared shell: MemberShell, MemberSidebar, MemberTopbar, MemberWorkspaceFrame, MemberAuthGate
│   │   │   │       ├── hooks/          # Shared hooks: useMemberAuthActions, useWorkspaceTheme
│   │   │   │       ├── styles/         # Unified 3-hue palette (palette.css), shell.css, components.css
│   │   │   │       ├── admin/          # Tier 2: CMS Admin panel (owner / editor)
│   │   │   │       │   ├── components/ # Admin-only shared UI (AdminToolbar, DashboardPanel, KeyValueList, AdminAvatar)
│   │   │   │       │   └── pages/      # dashboard, settings, content, inquiries, administrators, activity, jobs
│   │   │   │       └── tasks/          # Tier 3: Member & coordinator task workspace
│   │   │   │           ├── components/ # Tasks-only shared UI (TaskCard, AllocationModeBadge, AssigneePicker, LedgerItem, ...)
│   │   │   │           └── pages/      # Decomposed pages: overview/, my-tasks/, reviews/, manage/, reports/
│   │   │   └── shared/                 # Technical primitives only (api/client.js, Turnstile.jsx)
│   │   └── scripts/                    # prepare-content.mjs, generate-static-routes.mjs, deploy-preview.mjs
│   └── api/               # Hono TypeScript API on Cloudflare Workers + local Node
│       ├── src/
│       │   ├── http/                   # HTTP composition, middleware, public & admin routers
│       │   ├── db/                     # Drizzle schema (src/db/schema.ts), client, ports
│       │   ├── modules/                # Domain cohesion: auth, content, dashboard, inquiries, jobs, media, tasks, ticker, etc.
│       │   ├── integrations/           # Cloudinary, Gmail API, Finnhub, Turnstile
│       │   ├── uow.ts                  # UnitOfWork & TransactionalScope (isolates routes/services from DB drivers)
│       │   └── worker.ts               # Cloudflare Workers entrypoint + Cron triggers
│       └── db/migrations/              # Committed SQL migrations (0000 - 0005)
├── packages/
│   └── contracts/         # Shared Zod schemas & HttpError (@kcf/contracts)
├── tests/                 # Unit, DOM, contracts, and Playwright E2E suites
└── docs/                  # Architecture, API, deployment, and testing documentation
```

---

## 2. Key Architectural Invariants & Data Flow

1. **Ownership rule**: `app -> features/{public-website, member-website/{admin, tasks}} -> shared`.
   - `features/public-website` and `features/member-website` do NOT import each other's UI or state.
   - `ContentProvider` is mounted by `AppProviders.jsx` **only** on public routes; member workspaces never poll public CMS snapshots.
2. **Three-Tier Component Hierarchy**:
   - **Tier 1** (`member-website/components/`): Genuine cross-panel UI primitives (`Button`, `ButtonLink`, `RedirectLink`, `StatCard`, `Badge`, `ModalDialog`, `SearchField`, `FilterPills`, `PageHeading`, `PanelHeading`, `Pagination`, `LoadingState`, `EmptyState`, `WorkspaceThemeToggle`).
   - **Tier 2** (`member-website/admin/components/`): Reusable admin components (`AdminToolbar`, `DashboardPanel`, `KeyValueList`, `AdminAvatar`).
   - **Tier 3** (`member-website/tasks/components/`): Reusable task components (`TaskCard`, `AllocationModeBadge`, `AssigneePicker`, `InstantAllocationSwitch`, `LedgerItem`, `PointsPill`, `ProofLinkPills`, `SubmissionPreview`).
3. **Decomposed Task Pages**:
   - `overview/` → `OverviewPage.jsx` (97 lines) + `OverviewStatsGrid.jsx`, `UrgentDeliverablesPanel.jsx`, `PointsHistoryModal.jsx`.
   - `my-tasks/` → `MyTasksPage.jsx` (139 lines) + `AssignmentCard.jsx`, `SubmitDeliverableModal.jsx`.
   - `reviews/` → `ReviewsPage.jsx` (129 lines) + `EvaluationCard.jsx`.
   - `manage/` → `ManageTasksPage.jsx` (160 lines) + `CreateTaskForm.jsx`, `ManagedTaskCard.jsx`, `TaskAssigneesModal.jsx`, `EditTaskModal.jsx`.
   - `reports/` → `ReportsPage.jsx` (183 lines) + `ReportKpiGrid.jsx`, `ReportAlertsSection.jsx`, `MemberReliabilityTable.jsx`, `MemberDrilldownModal.jsx`, `PointAdjustmentModal.jsx`.
4. **CMS Topology Split (Site Settings vs. Content)**:
   - **Site Settings** (`/admin/settings` & `/api/v1/admin/settings`): Houses 5 global configuration entities: `event`, `social`, `footer`, `ticker`, and `radar` (under a unified flat list, no spatial segregation).
   - **Content** (`/admin/content` & `/api/v1/admin/content`): Exclusively houses 4 collection entities: `members`, `teams`, `cases`, and `simulators`.
   - Media uploads (`InlineMediaUpload.jsx`) are performed inline during member creation/editing; standalone `/admin/media` is removed.
   - Deleting an entry unpublishes it to the Deleted tab; permanent database erasure only happens on second delete from inside the Deleted tab.
5. **Member Ranks & FIC Singleton**:
   - Regular members have strictly 4 types: `Leadership`, `Senior Executive`, `Executive`, and `Alumni`.
   - Faculty in Charge (FIC) is a special 5th singleton type with dedicated top card immutability in settings (`payload.memberType === 'fic'`, visually locked with compact `"FIC"` badge, `cursor-default select-none`, and lock icon).
   - Concurrent FIC creation is prevented via PostgreSQL advisory locking and transactional check (`findActiveFicMember(excludeId)`). Unrestricted self-updates by the existing FIC are guaranteed via `excludeId`.
   - In both public and admin views, members sharing a rank bracket (e.g. Executives of Web Domain) are ordered strictly by the numeric Display Order field (`order`), with name alphabetical fallback.
6. **Toast & Feedback System**:
   - Authoritative top floating pill (`AppleToast.jsx`, `toast.js`) replaces redundant in-card status boxes, featuring a polished `Dismiss` micro-pill and consuming strict 3-hue semantic tokens (`--member-success-*`, `--member-danger-*`).
7. **Theme & Color System**:
   - 3-Hue Cardinal/Wine palette defined in `apps/web/src/features/member-website/styles/palette.css` (`--member-accent: #991B1B` light, `#DC2626` dark).
   - SVG morphing theme toggle (`WorkspaceThemeToggle.jsx`) with clockwise sun-ray cascade, stored in `localStorage` (`kcf_workspace_theme`) and synced across tabs.
8. **Backend UnitOfWork**:
   - Routes and services never import database drivers or raw SQL directly; all persistence goes through `store` / `UnitOfWork`.
9. **Task & Point Ledger Invariants**:
   - All monthly reporting and points ledger entries bucket by `Asia/Kolkata` (`UTC+05:30`) `YYYY-MM` boundaries.
   - Instant jobs award points immediately only on on-time submission; late submissions fallback to review queue. Evaluatory jobs always require coordinator/owner evaluation.

---

## 3. Fast Command Reference

- Development: `npm run dev:all` (Node API + Vite), `npm run dev` (frontend only), `npm run server` (API only).
- Verification: `npm run lint` (Oxlint), `npm run typecheck` (`tsc --noEmit`), `npm test` (Unit/DOM/HTTP tests).
- Build & Preview: `npm run build:web`, `npm run deploy:preview` (deploys to `kcf-website-preview` on `*.workers.dev`).
- E2E: `npm run test:e2e` (Playwright in Chrome).

---

## 4. Full Documentation Map

- Detailed Memory Map: [.agents/memory-map.md](../memory-map.md)
- Web Application Guide: [apps/web/README.md](../../apps/web/README.md)
- System Architecture: [docs/architecture.md](../../docs/architecture.md)
- API Inventory: [docs/api.md](../../docs/api.md)
- Color Palette & Theme: [docs/color-palette-architecture.md](../../docs/color-palette-architecture.md)
- UI & Accessibility Conventions: [docs/ui-conventions.md](../../docs/ui-conventions.md)
- Deployment Guide: [docs/deployment.md](../../docs/deployment.md)
