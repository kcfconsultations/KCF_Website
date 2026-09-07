# Verification

## Automated checks

```sh
npm run lint
npm test
npm run build
```

`tests/dom-contract.test.js` uses Node's built-in runner, Vite's JSX loader, React
server rendering, and an in-memory router. No external provider request is needed.
Checks cover routes, crawlable navigation, main/skip-link structure, unique IDs and ARIA targets,
pillar buttons, case structure, Member controls, hidden duplicate ticker quotes,
retained components, and case-data invariants.

Server rendering does not exercise effects, native dialogs, focus, canvas, or
scoring interactions. Verify these in a real browser.

## Browser checklist

Use desktop (1440 × 1000) and mobile (390 × 844).

1. Let the intro finish. Confirm one main and one page-level h1; keyboard-activate
   the skip link and check focus/scroll position.
2. Navigate `/` → `/cases` → `/members` with header and footer. Check URL, active-link
   state, main focus, Back/Forward, and a direct refresh on each page. Mobile menu
   state must match visibility and close after selection.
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
9. Inspect the document head at every route: title, description, canonical, Open
   Graph URL, and JSON-LD must match the current route. Check an unknown URL returns
   the static 404 after deployment.

Keep transient screenshots under `output/playwright/`.

## Last verification: 2026-09-07

- Lint: clean. Full test suite: 19/19 passed. Production build emits distinct home,
  Cases, Members, and 404 HTML plus the 1200×630 social card. It passed with the
  existing large Three.js chunk warning.
- Browser routing passed against the production preview: header navigation changed
  `/` → `/cases` → `/members`, a direct Cases reload retained its page/title, and
  Back/Forward restored the matching URL and title. No browser console errors appeared.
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

## Globe stand update (2026-09-04)

The test suite now includes three checks in `tests/globe-stand.test.js` for PNG
dimensions, bearing/pole contact, and orthographic sizing across breakpoints and
expansion (10 tests total). Desktop, expanded and 390-pixel mobile screenshots were
checked, including a pointer drag. The globe-to-stand width ratio stayed ~0.6981
in all three states. The old `THREE.Clock` warning was removed by using animation
frame timestamps. The separate large Three.js build-chunk warning remains.

## Third-ring expansion update (2026-09-04)

`tests/radar-layout.test.js` adds B-containment, third-ring target diameter, and
collapsed bearing-registration checks. Only the detached globe expands. Verify equal
letter heights, a 560ms centering phase before 1100ms ease-in-out growth, one
persistent canvas, click/Escape restoration, and drag without toggling. Check
280/340/370px ring sizes: target globe diameters are 200/260/290px respectively.

Browser checks passed at 390px and 1440px viewports: equal letter heights (84px
and 111px), centered expanded globe, click/Escape restoration, and no collapse
during a 30-step drag. The live canvas stayed mounted through expansion.

## Third-ring expansion and smoother motion (2026-09-04)

Expansion now ends on the third circle from the outside—the 40px-inset ring—rather
than midway between A and B. Target globe diameters are therefore 200px, 260px and
290px for 280/340/370px rings. It centers for 560ms before a 1100ms symmetric
ease-in-out resize; this replaces the fast 700ms ease-out that made the sphere
appear to jump directly from small to large.

## Transform scaling and expanded globe markers (2026-09-04)

The mounted globe keeps its collapsed layout dimensions and uses only `transform:
translate(...) scale(...)` for growth and shrink. Three.js raises its internal render
resolution during the scale so the texture does not blur. Hotspots and their halos
are intentionally visible in the expanded mode, and hover continues to expose their
data details.

Browser sampling verified continuous transform matrices from scale 1.00 to 5.02 on
expansion and 5.02 back to 1.00 on restoration, with several intermediate values in
each direction. Expanded screenshots visibly include the globe data pins and halos.

## Component transitions and fixed hotspot cards (2026-09-04)

The monogram/full name transitions with 420ms opacity and 560ms translate/scale
motion; badges use separate 360ms opacity and 520ms scale motion. This avoids a
single-frame disappearance while the globe begins centering. The hotspot card is a
fixed 192px overlay outside the transformed canvas and clamps its anchor to the radar
viewport. The invisible dot hit mesh has radius 0.06 versus the visible dot's 0.042.

## Main C-band alignment and persistent background (2026-09-04)

This supersedes the equal-PNG-box heights and hidden backgrounds in the previous
entry. K/F are 10% shorter; the main C band's outer edges (source y=190–1110) now
align with their top and bottom. Hardware is deliberately outside that shared
height. The full name increased by 2px to 11px mobile / 12px desktop.

The fourth radar-layout test checks both band edges independently of image padding
(14 tests total). During expansion, only monogram/full name and badges fade out;
the grid, rings and sweep stay intact. Keep the globe's solid core opaque and its
surrounding canvas transparent. Browser QA should check both geometry and actual
WebGL alpha, not just the CSS visibility of background layers.

Verified at 1440×1000 and 390×844: main-band alignment error below 0.03px,
K/F heights 99.89px and 75.59px, full-name sizes 12px and 11px, and no mobile
horizontal overflow. Expanded desktop WebGL samples inside the globe had alpha
255 while an outside corner had alpha 0; background layer opacity stayed 1 (grid
0.4), with monogram/badge opacity 0. Desktop/mobile collapsed and expanded views
were visually reviewed; Escape restoration passed. The enlarged wordmark sits at
58% of the ring height to clear the lower badge. Lint, all 14 tests and production
build pass; only the existing large Three.js chunk build warning remains.

## Remaining accessibility review

This is not a full accessibility audit. Remaining review includes WebGL hotspot
keyboard access, motion pause controls, complete reduced-motion support, contrast,
intro/background focus, screen-reader announcement quality and real-device touch.
Marketing claims and misleading newsletter success copy need separate content review.
