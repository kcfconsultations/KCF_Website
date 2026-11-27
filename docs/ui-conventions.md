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

## Public website typography and text color

`public-website/styles/public-typography.css` owns public typography within the
`.public-site` shell. IBM Plex Sans is the heading family, usually weight 500;
Source Sans 3 is the reading and control family. Monospace is reserved for code,
market data, and technical diagrams. Fonts load with `display=swap` and readable
system fallbacks. Workspace font and theme tokens remain independently scoped.

Use neutral `--public-ink` for headings, `--public-secondary` for reading text,
and `--public-muted` for supporting metadata. Ordinary headings do not use
colored words, gradients, glow, or animated colors. The Home and Cases hero
headlines are explicit exceptions: their local hero styles give the headlines a
platinum/cardinal metallic finish. Mouse light and a small perspective tilt
update CSS variables directly; touch and reduced-motion users see the static
finish. Keep small labels readable
without excessive letter spacing or mandatory uppercase. Public display sizes
are responsive; main reading text is at least 15px and ordinary labels 14px.

Use cardinal `#991B1B` for filled primary actions, `#DC2626` for small active
marks, and `#F87171` for error/link ink on dark backgrounds. Green and amber
communicate results, warnings, or institutional faculty distinctions. Do not
assign decorative colors to member ranks or passive metric labels. Artwork may
keep its material colors; regular page text follows the shared type system.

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
- Public Members (`MembersPage.jsx`) renders an explicit Frame 1 skeleton while
  loading and a static minimalist failure card across load errors without
  shifting the `"Meet Our Team."` heading position.
- CMS entries (`admin/lib/entry-state.js`) label saved drafts as
  `Saved draft (unpublished)` and color every non-published state
  (`data-entry-state` / `data-group-state` across collapsed rows, expanded and
  direct editors, collapsed Alumni group summaries, Dashboard drafts, and
  Revision History) using `palette.css` tokens while keeping normal `Published`
  entries neutral; member/collection sorting and grouping stay anchored to
  `savedEntry` (`baseline`) until draft save commits.
- Preserve global focus-visible outlines and workspace skip links in
  `apps/web/src/styles/global.css` and `member-website/styles/shell.css`.

## Section typography and architectural underlines (public website)

- Major section headings follow a standardized visual hierarchy: `.section-title` with neutral ink. Existing `.section-title-accent` spans inherit the heading color.
- Pair major section and page headings with `<TitleUnderline />` (two-stage SVG signal rule: circular cardinal dot + tapered cardinal bar, platinum-slate dot + tapering slate rail; `align="center"` for centered headings), including `AboutPath`'s main heading (`"Consulting, decoded."`) and its `"So… what is consulting?"` and `"How a consultant thinks"` stop headings.
- Headings must retain accessible semantic tags (`<h2>`, `<h3>`) with unique `id` attributes linked to containing sections via `aria-labelledby`.

## Viewport scroll reveals and motion policy

The home About path (`pages/home/about-path/`) is a modular, pinned, scroll-scrubbed
exception to ordinary reveals. Its camera, constellation-to-circuit transition,
copy reveals and character effects derive from scroll position and reverse with
scrolling. SSR and reduced motion expose a complete static document; runtime
preference changes restore that layout. Only layout changes update React state;
frame painting writes CSS variables/SVG attributes. Keyboard focus on its final
link reveals the final frame before interaction. Its intro decode word is an
explicit text-colour exception: seeded red letters rise from 40% to full accent
coverage as it resolves. In-flow glyph cells contract to cached letter widths
so the following text moves left without overlap; only that word loses its underline.
In the canteen stop, `"They find out."` uses a scroll-driven cardinal-red sweep, and in
the bulb stop, `"Every branch fits"` renders in solid cardinal red without an underline
(`ap-accent-text`), followed by plain `" on this path."`.
The Method and How we do it stops share a scroll-controlled reading hold: their
camera/pulse pause at measured card centres while all four headings underline, then depart. On mobile (`< 768px`), Method centres on its heading and four cards (excluding the trailing skills pills) and How we do it scales card spacing with `svh` to fit its heading and four cards cleanly in the viewport. The
hold uses pure timeline phases, so reverse scrolling restores every prior frame.
The bulb stop uses an inverted, pale sketch bulb with a scroll-driven
cardinal-red current through the coil and a prominent halo/drop-shadow edge glow when powered, replacing the old
right-side input traces. It remains decorative and shows a static completed
illustration with reduced motion. On mobile (`< 768px`), the final segment routes the single main trace from the left rail into the centred final ring and keeps the `"Meet the team"` `/members` link.

- Scroll-reveals use `useScrollReveal({ threshold })`:
  - Initialize state lazily with `useState(() => !window || matchMedia('prefers-reduced-motion').matches)` to guarantee SSR safety and eliminate cascading render warnings.
  - Transition elements using GPU-accelerated utility classes: `.scroll-reveal` (translateY rise), `.scroll-reveal-left` (translateX slide), and `.scroll-reveal-scale` (scale bloom) activated by `.is-revealed`.
  - Sequential groups use `.stagger-1` through `.stagger-7` (60ms incremental delays).
- Pointer movement on hero/domain backgrounds is decorative; meaningful actions remain native controls. Custom progress visuals supply full progressbar attributes.
- Keep text stable during pointer movement. Decorative scene tracking may update CSS custom properties directly; reserve pointer-driven lettering effects for the explicitly designed Home and Cases hero headlines.
- 3D elements (such as `RollerSpindle3D` cylinders and perspective cards) enforce `transform-style: preserve-3d` and `backface-visibility: hidden` for smooth 60/120fps GPU compositing.
- `@media (prefers-reduced-motion: reduce)` immediately reveals all elements (`opacity: 1`, `transform: none`) and disables transitions, theme-toggle SVG delays, marquee loops, and 3D hover extrusion.

Prefer role/name browser locators. Ownership selectors can use
`[data-component="case-simulator"] [data-part="answer-option"]`. Avoid positional
selectors and Tailwind class matching. Run lint, tests, build, and the browser
checklist after structural changes; these checks are not WCAG certification.
