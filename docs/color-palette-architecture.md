# Unified Minimalist Color Architecture & Theme System

## 1. Executive Summary & Design Rationale
The KCF Administration Panel (`/admin`) and Task Workspace (`/tasks`) previously used disparate color themes: the Admin panel relied on Burgundy accents (`#922B3D`) while Tasks used Corporate Navy (`#1E3A5F`).

To establish a coherent brand identity, reduce cognitive friction for members moving across tools, and guarantee high optical legibility across both daytime and night-shift environments, both workspaces are unified inside `apps/web/src/features/member-website/` under a single **3-Hue Chromatic Architecture** generated and calibrated in **Google Stitch** (`projects/4754105895149607842`).

---

## 2. The 3-Hue Chromatic Discipline

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        3-HUE CHROMATIC DISCIPLINE                      │
├──────────────────────────┬──────────────────────┬──────────────────────┤
│ 1. SINGLE BRAND ACCENT   │ 2. FOUNDATION SLATE  │ 3. SURFACE CANVAS    │
│    Cardinal / Wine       │    High-Legibility   │    Light & Dark      │
│    (#991B1B / #DC2626)   │    (#0F172A / #94A3B8)│    (#FFFFFF / #09090B│
└──────────────────────────┴──────────────────────┴──────────────────────┘
```

1. **Single Brand Accent (Cardinal / Wine)**:
   - **Light Mode (`#991B1B` - Cardinal Wine)**: A dignified, authoritative crimson that exceeds WCAG AAA contrast ratio on light backgrounds (> 7.5:1).
   - **Dark Mode (`#DC2626` - Crimson Wine)**: Calibrated for luminescence against obsidian zinc surfaces without optic glare, with `#F87171` (`--member-link-hover`) for crisp hover luminescence on text actions.
2. **Foundation Slate (Legibility Spectrum)**:
   - Neutral slate ramp spanning from `#0F172A` (deep ink) down to `#64748B` / `#94A3B8` (muted labels) and `#E2E8F0` / `#27272A` (dividers).
3. **Surface Canvas (Tiers 0, 1, 2)**:
   - **Light Canvas**: `#F8FAFC` base with `#FFFFFF` cards and `#F1F5F9` elevated controls.
   - **Dark Canvas (Obsidian)**: `#09090B` base with `#121215` cards and `#18181C` elevated controls.

---

## 3. Design Token Mapping Matrix

All workspace tokens live in `apps/web/src/features/member-website/styles/palette.css` on `.kcf-member` (`--member-*`), with aliases (`--admin-*` and `--tasks-*`) exposed for panel-specific rules:

| Token Concept | Canonical Variable | Light Mode Value | Dark Mode Value | Usage Guideline |
| :--- | :--- | :--- | :--- | :--- |
| **Primary Accent** | `--member-accent` | `#991B1B` | `#DC2626` | Active indicators, CTAs, focus rings, brand cues |
| **Accent Hover** | `--member-accent-hover` | `#7F1D1D` | `#EF4444` | Hover & pressed states for primary buttons |
| **Link Hover** | `--member-link-hover` | `#7F1D1D` | `#F87171` | Hover text color for accent redirect links (`Manage content →`, `Edit site settings →`) |
| **Accent Tint** | `--member-tint` | `#FEF2F2` | `rgba(220, 38, 38, 0.14)` | Active sidebar item fills, subtle badge fills |
| **Accent Border** | `--member-accent-border` | `rgba(153, 27, 27, 0.22)`| `rgba(220, 38, 38, 0.35)` | Outline on active items and danger tags |
| **Accent Glow** | `--member-accent-glow` | `rgba(153, 27, 27, 0.25)`| `rgba(220, 38, 38, 0.40)` | Animated underline bloom & focus glow |
| **Canvas Background** | `--member-canvas` | `#F8FAFC` | `#09090B` | Outer viewport background |
| **Surface (Tier 1)** | `--member-surface` | `#FFFFFF` | `#121215` | Cards, sidebars, topbars, panels, tables |
| **Elevated (Tier 2)** | `--member-surface-elevated`| `#F1F5F9` | `#18181C` | Dropdowns, hover backgrounds, table headers |
| **Line Hairline** | `--member-line` | `#E2E8F0` | `#27272A` | 1px border dividers and card perimeters |
| **Line Strong** | `--member-line-strong` | `#CBD5E1` | `#3F3F46` | Inputs, active dividers, table lines |
| **Ink Text** | `--member-ink` | `#0F172A` | `#FAFAFA` | Primary headings, table text, numbers |
| **Muted Text** | `--member-muted` | `#64748B` | `#94A3B8` | Breadcrumbs, subtitles, table headers |
| **Subtle Text** | `--member-subtle` | `#94A3B8` | `#71717A` | Metadata, timestamps, placeholders |

---

## 4. Three-Tier Component Hierarchy (`member-website/`)

1. **Tier 1 — Cross-Panel Root (`member-website/components/`)**:
   - **Topbar Navigation (`MemberTopbar.jsx`)**: Clean box-less `::after` animated underline (`scaleX(0)` → `scaleX(1)`) with `cubic-bezier(0.16, 1, 0.3, 1)` on "Public website ↗", "Task workspace", and "CMS admin".
   - **Redirect Links (`RedirectLink.jsx`)**: Variants `accent`, `ink`, `row`, and `pill` with smooth `color` + `text-decoration-color` transitions and directional arrow nudges (`translateX(2.5px)` or `translate(2px, -2px)`).
   - **Buttons (`Button.jsx`)**: Variants `default` (neutral surface → `--member-tint` + `--member-accent-border` + `--member-link-hover` text on hover), `primary`, `secondary`, and `danger`.
   - **KPI & Metric Cards (`StatCard.jsx`)**: Shared `.member-stat-card` supporting `<Link>` cards (`to`) in Admin Overview and `<article>` KPI cards (`attention`, `danger`) in Tasks.
   - **Shared Controls & Feedback**: `Badge`, `EmptyState`, `FilterPills`, `LoadingState`, `ModalDialog`, `PageHeading`, `Pagination`, `PanelHeading`, `SearchField`, `StatusFilter`, and `WorkspaceThemeToggle`.
2. **Tier 2 — Admin Shared (`member-website/admin/components/`)**:
   - `AdminToolbar`, `DashboardPanel`, `KeyValueList`, and `AdminAvatar`.
3. **Tier 3 — Tasks Shared (`member-website/tasks/components/`)**:
   - `TaskCard`, `AllocationModeBadge`, `AssigneePicker`, `InstantAllocationSwitch`, `LedgerItem`, `PointsPill`, `ProofLinkPills`, and `SubmissionPreview`.

---

## 5. Theme Switching & Morphing Icon Architecture

- **Switch Placement**: Located in the shared `MemberTopbar` right action group (`WorkspaceThemeToggle.jsx`, between "Public website ↗" and "Sign out").
- **SVG Morphing Choreography**:
  - Uses a unique `<mask>` per instance (`useId()`) with an animated cutout circle (`.theme-mask-cutout`) and 8 radial sun rods (`.theme-ray-0` through `.theme-ray-7`).
  - **Dark → Light**: The concave crescent moon cutout expands outward to reveal a full sun disc, followed by 8 sun rays appearing sequentially in a clockwise staggered wave starting at 12 o'clock (`160ms`–`405ms`).
  - **Light → Dark**: The 8 sun rays retract sequentially in clockwise order (`0ms`–`210ms`), followed by the mask cutout carving the concave crescent moon back into place (`240ms` delay).
  - Respects `@media (prefers-reduced-motion: reduce)` by disabling transitions and delays cleanly.
- **Persistence & Cross-Tab Sync**: Managed through `member-website/hooks/useWorkspaceTheme.js` reading/writing `localStorage` key `kcf_workspace_theme`, synchronized via `storage` and custom intra-tab events, and applied as `.theme-light` / `.theme-dark` and `data-theme` on `.kcf-member`.
