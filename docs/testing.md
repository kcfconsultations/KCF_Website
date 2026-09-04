# Verification

## Automated checks

```sh
npm run lint
npm test
npm run build
```

`tests/dom-contract.test.js` uses Node's built-in runner, Vite's JSX loader, and
React server rendering. No additional test dependency or external provider request
is needed. Checks cover main/skip-link structure, unique IDs and ARIA targets,
pillar buttons, case structure, Member controls, hidden duplicate ticker quotes,
retained components, and case-data invariants.

Server rendering does not exercise effects, native dialogs, focus, canvas, or
scoring interactions. Verify these in a real browser.

## Browser checklist

Use desktop (1440 × 1000) and mobile (390 × 844).

1. Let the intro finish. Confirm one main and one page-level h1; keyboard-activate
   the skip link and check focus/scroll position.
2. Navigate Home → Cases → Members with header and footer. Check selected-page state
   and main focus. Mobile menu state must match visibility and close after selection.
3. Keyboard-open each pillar. Check dialog name, scrolling, Tab/Shift+Tab containment,
   Escape dismissal, and focus return to its trigger. Background must be inert.
4. Open Connect; switch audiences and check pressed state/detail content. Test close,
   focus return and clipboard rejection without a false success claim. Do not send
   mail or submit the external registration form during QA.
5. Test Cases filters. Choose a wrong answer, then attempt another: the second action
   must not alter selection/score. Finish both scenarios, retry and switch scenarios.
   Check question/result focus and feedback announcements.
6. Test both Members selector rows against the same preview and pressed state.
7. Check newsletter labeling/email validation. Submission is local-only, not a real
   mailing-list integration test.
8. Inspect globe expansion, card layout, dialog overflow, focus outlines, horizontal
   overflow and console errors. Also check reduced motion.

Keep transient screenshots under `output/playwright/`.

## Last verification: 2026-09-04

- Lint: clean. DOM-contract tests: 7/7 passed. Production build: passed with the
  existing large Three.js chunk warning.
- Browser: keyboard pillar opening, Tab containment, Escape and trigger focus
  restoration passed. Page navigation correctly focused main.
- Simulator: answer locking, retry, scenario switching and filters passed; the
  exercised answer paths scored 2/3 for VoltDrive and 2/2 for NeoPay as expected.
- At 390 × 844, mobile navigation closed after selection; Members/Contact previews
  updated, the dialog fit the viewport and scrolled, and focus returned on close.
  Members document width equaled the 390 px viewport (no horizontal overflow).
- Shared marquee animation resolved to `none` under reduced-motion emulation.
- Desktop Home and mobile Contact screenshots were visually reviewed. Browser
  console had no errors; the existing globe emitted a `THREE.Clock` deprecation warning.

The rest of the checklist remains a guide, not a claim that every listed manual
or assistive-technology test was performed.

## Known limits

This is not a full accessibility audit. Remaining review includes WebGL hotspot
keyboard access, motion pause controls, complete reduced-motion support, contrast,
intro/background focus, screen-reader announcement quality and real-device touch.
Marketing claims and misleading newsletter success copy need separate content review.
