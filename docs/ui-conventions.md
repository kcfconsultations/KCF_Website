# Frontend UI conventions

These conventions apply across `public-website` and `member-website` (both the
`/admin` CMS workspace and the `/tasks` member & coordinator workspace). They
define durable semantic, accessibility, ownership, and test-selector rules;
page-specific visual work belongs with the feature or panel that owns it.

## Naming contract

Native HTML describes purpose; stable data attributes describe ownership; CSS
tokens and utility classes describe appearance. Do not use utility class order
as component identity.

| Mechanism | Purpose | Example |
| --- | --- | --- |
| `data-component` | Component or major feature boundary | `pillars-grid`, `admin-workspace`, `tasks-workspace` |
| `data-page` | Rendered state-based view | `home`, `cases`, `members` |
| `data-part` | Meaningful local region/control | `answer-options`, `panel`, `module-selector` |
| Domain attributes | Repeated record identity | `data-pillar="learn"`, `data-scenario="voltdrive"`, `data-symbol="TCS"` |
| `id` | Unique anchor or accessibility target | `main-content`, `admin-main`, `tasks-main` |
| `aria-labelledby` | Link to a visible heading | `aria-labelledby="pillars-title"` |

Use lowercase kebab-case. Scope parts to their component; part names can repeat.
Use stable domain IDs, not array indexes for reorderable content. Use React
`useId` whenever a reusable form or section component can mount multiple times or
binds labels and helper descriptions dynamically.

## Three-tier `member-website` primitive ownership

Inside `apps/web/src/features/member-website/`, UI components follow three
ownership tiers so `/admin` and `/tasks` share genuine primitives without
cross-importing domain specifics:

1. **Root (`member-website/components/`)**: Cross-panel primitives (`Button`,
   `ButtonLink`, `RedirectLink`, `Badge`, `StatCard`, `ModalDialog`, `SearchField`,
   `StatusFilter`, `FilterPills`, `PageHeading`, `PanelHeading`, `Pagination`,
   `EmptyState`, `LoadingState`, `WorkspaceThemeToggle`).
2. **Admin (`member-website/admin/components/`)**: CMS-only reusable patterns
   (`AdminToolbar`, `DashboardPanel`, `KeyValueList`, `AdminAvatar`).
3. **Tasks (`member-website/tasks/components/`)**: Task/ledger domain blocks
   (`TaskCard`, `AllocationModeBadge`, `AssigneePicker`,
   `InstantAllocationSwitch`, `LedgerItem`, `PointsPill`, `ProofLinkPills`,
   `SubmissionPreview`), while screen-specific forms and modals sit beside their
   page orchestrator in `tasks/pages/<screen>/`.

## Semantics and form accessibility

- Use `header`, `nav`, `main`, `section`, `article`, `footer`, `ul`/`li`, `dl`,
  and `figure` when their meaning fits. Major sections need a heading or
  accessible name.
- A `div` is correct for layout only. It does not need an invented role, name,
  ID, or unique class.
- Use buttons (`Button`) for actions and anchors (`RedirectLink` / `ButtonLink`)
  for destinations. Internal routes use `Link`/`NavLink`; external proof links
  open with `target="_blank"` and `rel="noopener noreferrer"`. Active route links
  use `aria-current="page"`.
- Pillar cards pair an article with a full-card native button. Do not put nested
  interactive content below the button overlay without redesigning it.
- Native buttons contain text, spans, and icons, not headings, block paragraphs,
  or nested buttons. Default reusable action buttons to `type="button"`.
- **Explicit label & hint association**: Always pair `<label htmlFor={id}>` with
  a matching control `id` (`useId()`), even when the input is nested inside the
  label. Place helper/format hints above inputs and connect them via
  `aria-describedby` so browser autocomplete popovers never obscure them.
- **Disambiguated repeated row actions**: In tables or lists with repeated action
  buttons (e.g. `Inspect` or `Adjust` per member row), provide an `aria-label`
  that starts with the exact visible button text followed by the row subject
  (e.g. `aria-label="Inspect Aarav Sharma"` for visible text `Inspect`).

## State and keyboard behavior

- Filters and previews use named groups and `aria-pressed`. They are not ARIA
  tabs and do not claim tab-list keyboard behavior.
- Disclosures use `aria-expanded` and `aria-controls` pointing to a real target.
- Use `ModalDialog`: it opens native `<dialog>` via `showModal`, handles Escape,
  makes background content inert, restores focus on close, and constrains body
  overscroll. Key stateful modal forms by target entity/nonce so opening a new
  record resets form state without `useEffect` synchronization.
- Use `ConfirmDialog` (`requestConfirm` in `member-website/components/confirm.js`)
  instead of `window.confirm` for in-app destructive, archive/restore, and
  unsaved-change confirmation prompts so confirmations stay inside the native
  `<dialog>` top layer and inherit `.theme-light` / `.theme-dark` workspace tokens.
- Answer buttons use `aria-disabled` after submission to retain focus. The
  handler must also guard repeated scoring. Progression focuses the new
  question/result.
- Announce concise feedback through polite `role="status"` and `role="alert"`
  regions, not every animation frame or quote. Repeated marquee copies are
  hidden from assistive technology.
- Workspace actions use the shared `AppleToast` for success and error feedback
  in both themes. When a data request fails before records load, keep a visible
  in-page error with retry guidance as well as the toast; do not show an empty
  list as if the request succeeded.
- Preserve global focus-visible outlines and workspace skip links in
  `apps/web/src/styles/global.css` and `member-website/styles/shell.css`.

## Section typography and architectural underlines (public website)

- Major section headings follow a standardized visual hierarchy: `.section-title` paired with `.section-title-accent` for glowing ember emphasis.
- Pair major section headings with `<SectionTitleUnderline />`:
  - 44px glowing scarlet gradient lead bar (`#ff4518` to `#ff884d`);
  - 3px ember apex dot (`#ff544a`);
  - 140px architectural fading guide track line (`#27272a`).
- Headings must retain accessible semantic tags (`<h2>`, `<h3>`) with unique `id` attributes linked to containing sections via `aria-labelledby`.

## Viewport scroll reveals and motion policy

- Scroll-reveals use `useScrollReveal({ threshold })`:
  - Initialize state lazily with `useState(() => !window || matchMedia('prefers-reduced-motion').matches)` to guarantee SSR safety and eliminate cascading render warnings.
  - Transition elements using GPU-accelerated utility classes: `.scroll-reveal` (translateY rise), `.scroll-reveal-left` (translateX slide), and `.scroll-reveal-scale` (scale bloom) activated by `.is-revealed`.
  - Sequential groups use `.stagger-1` through `.stagger-7` (60ms incremental delays).
- Pointer movement on hero/domain backgrounds is decorative; meaningful actions remain native controls. Custom progress visuals supply full progressbar attributes.
- High-frequency pointer tracking (e.g. 3D hero tilt, spotlight coords) binds to CSS custom properties (`--tilt-x`, `--tilt-y`, `--mouse-x`, `--shadow-x1`) to avoid triggering React virtual DOM tree re-renders during mouse move events.
- 3D elements (such as `RollerSpindle3D` cylinders and perspective cards) enforce `transform-style: preserve-3d` and `backface-visibility: hidden` for smooth 60/120fps GPU compositing.
- `@media (prefers-reduced-motion: reduce)` immediately reveals all elements (`opacity: 1`, `transform: none`) and disables transitions, theme-toggle SVG delays, marquee loops, and 3D hover extrusion.

Prefer role/name browser locators. Ownership selectors can use
`[data-component="case-simulator"] [data-part="answer-option"]`. Avoid positional
selectors and Tailwind class matching. Run lint, tests, build, and the browser
checklist after structural changes; these checks are not WCAG certification.
