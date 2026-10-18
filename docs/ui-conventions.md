# Frontend UI conventions

These conventions apply to the public website and administration workspace.
They define durable semantic, accessibility, ownership, and test-selector rules;
page-specific visual work belongs with the feature that owns it.

## Naming contract

Native HTML describes purpose; stable data attributes describe ownership; Tailwind
utilities describe appearance. Do not use utility class order as component identity.

| Mechanism         | Purpose                               | Example                                                                 |
| ----------------- | ------------------------------------- | ----------------------------------------------------------------------- |
| `data-component`  | Component or major feature boundary   | `pillars-grid`, `case-study-card`, `contact-dialog`                     |
| `data-page`       | Rendered state-based view             | `home`, `cases`, `members`                                              |
| `data-part`       | Meaningful local region/control       | `answer-options`, `panel`, `module-selector`                            |
| Domain attributes | Repeated record identity              | `data-pillar="learn"`, `data-scenario="voltdrive"`, `data-symbol="TCS"` |
| `id`              | Unique anchor or accessibility target | `main-content`, `case-question`, `members-title`                        |
| `aria-labelledby` | Link to a visible heading             | `aria-labelledby="pillars-title"`                                       |

Use lowercase kebab-case. Scope parts to their component; part names can repeat.
Use stable domain IDs, not array indexes for reorderable content. Current pages are
single-instance and use fixed heading IDs; use React `useId` or an explicit prefix
before rendering more than one instance in the same view.

## Semantics first

- Use `header`, `nav`, `main`, `section`, `article`, `footer`, `ul`/`li`, and `figure`
  when their meaning fits. Major sections need a heading or accessible name.
- A `div` is correct for layout only. It does not need an invented role, name, ID,
  or unique class. Name useful boundaries, not every gradient, spacer or flex wrapper.
- Use buttons for actions and anchors for destinations. Internal page destinations
  use `Link`/`NavLink`; dialogs such as Connect remain buttons. Active route links
  use `aria-current="page"`.
- Pillar cards pair an article with a full-card native button. Do not put nested
  interactive content below the button overlay without redesigning it.
- Native buttons contain text, spans and icons, not headings, block paragraphs, or
  nested buttons. Add `type="button"` to new non-submit controls, especially in forms.
- Prefer visible text as the accessible name. Icon-only controls need a label;
  form labels use `htmlFor` and a matching control ID.

## State and keyboard behavior

- Filters and previews use named groups and `aria-pressed`. They are not ARIA tabs
  and do not claim tab-list keyboard behavior.
- Disclosures use `aria-expanded` and `aria-controls` pointing to a real target.
- Use `ModalDialog`: it portals native `dialog`, opens with `showModal`, handles
  Escape, lets the browser make the background inert and contain focus, restores
  focus on close, and locks body scrolling. Supply a visible title ID and a panel
  with `data-part="panel"` for viewport-constrained scrolling.
- Answer buttons use `aria-disabled` after submission to retain focus. The handler
  must also guard repeated scoring. Progression focuses the new question/result.
- Announce concise feedback through polite status regions, not every animation
  frame or quote. Repeated marquee copies are hidden from assistive technology.
- Preserve global focus-visible outlines and the skip link in `apps/web/src/styles/global.css`.

## Section typography and architectural underlines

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
- `@media (prefers-reduced-motion: reduce)` immediately reveals all elements (`opacity: 1`, `transform: none`) and disables transitions, marquee loops, and 3D hover extrusion.

Prefer role/name browser locators. Ownership selectors can use
`[data-component="case-simulator"] [data-part="answer-option"]`. Avoid positional
selectors and Tailwind class matching. Run lint, tests, build and the browser
checklist after structural changes; these checks are not WCAG certification.
