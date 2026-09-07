# Codex Memory Map

Updated from working source on 2026-09-07. Read this with `README.md` and `docs/`;
repository files are the shared project context, not a transcript of CLI sessions.

## Collaboration preference

- Keep this project memory map and relevant docs current whenever implementation,
  ownership, deployment, or operational behavior changes. This repository-scoped
  note is the durable context available to future agents working on this project.

## Project shape

- React 19 / Vite 8 / Tailwind 4 static frontend. Entry: `src/main.jsx`; shell:
  `src/App.jsx`; global CSS: `src/index.css`. Node 22.12+; verified on Node 24.
- React Router maps `/`, `/cases`, and `/members`; Connect stays a modal. Route
  metadata lives in `src/config/site.js`, client head updates in `RouteSeo`, and
  browser history/direct refresh are supported. There is no persistence.
- Intro sequence: `loading_rupee` → `logo_fade` → `interactive`. This is a timed
  animation, not measured network loading. Keep callback identities/timer cleanup stable.
- App owns the Join Google Form URL and contact-dialog state. Join opens a new tab;
  there is no `JoinModal.jsx`.

## Active component map

- Shared: `Navbar`, `Footer`, `ContactModal`, `ModalDialog`.
- Home: `Hero` → `RadarVisual`, `KineticKcfMarquee`, `PillarsGrid` →
  `PillarDetailModal`, `CallToAction`. `ImpactMetrics` is NOT mounted.
- Cases: `CasesPage` with simulator + archive and `StockTickerBanner`. Active case
  content lives in `src/data/cases.js` (two scenarios, four archive entries).
- Members: `MembersPage`, intentionally a coming-soon Directory/Network/Work preview.
- Connect: intentionally coming soon; audience preview, email copy, social links.
- `RadarVisual` contains the current dynamic Three.js globe, hover hotspots and tilt;
  `/world-map.png` is its texture. Preserve scene disposal, pointer handling and
  existing visual work when editing semantics. `/kcf-logo.png` is the shared brand asset.
- The hero monogram's C is now `public/globe-stand.png`, copied unchanged from the
  supplied transparent stand image in `.agents/input/`. `src/lib/globeStandGeometry.js`
  calibrates its two bearing contacts, crop, globe center/radius and orthographic camera.
  Keep the axle fixed; drag/wheel/autospin rotate only around it. Collapsed mounting
  remains calibrated to the stand. Expansion now deliberately detaches the globe:
  `src/lib/radarLayout.js` defines ring A, ring B (16px inset), and the third ring
  (40px inset), plus common visible letter height and shared ring-space coordinates.
  The mark fits inside B. A single canvas moves to center for 560ms, then grows for
  1100ms to the third ring's edge (A minus 80px) using CSS transform scale and a
  symmetric ease-in-out curve. Keep higher internal WebGL resolution while
  transformed. Globe data pins, halos and hover details remain visible when expanded.
  The hover card is a fixed-width, viewport-clamped sibling of the transformed globe;
  do not place it in the scaled canvas. Marker hit areas are intentionally larger than
  their visible dots.
  Main C-band bounds are y=190–1110 in the source PNG; align those edges to K/F,
  not the PNG box or knob. Shared band/K/F height is 27% of A, K/F width is 20%.
  Keep artwork offsets and bearing coordinates in the same scale. Full name: 11/12px.
  Stand, K/F, wordmark and badges fade/contract independently; grid/rings/sweep stay
  visible behind an opaque globe core. Only the canvas outside the globe is transparent.
  Click again or Escape shrinks then
  restores the mark. Do not reintroduce whole-scene scaling or remount the canvas.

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
- `src/App.css` and starter SVGs are not imported. `.agents/input/` holds ignored
  historical backups/designs, not authoritative source.
- Newsletter is a local-only demo, despite its success text. No email is stored/sent.
- Case metrics, alumni outcomes and globe claims are hardcoded and unverified.
- WebGL keyboard alternatives and full reduced-motion/contrast review remain open;
  this structural refactor is not a complete accessibility certification.

## Hosting and API

- Frontend requires no backend/env vars. Static ticker has 25 Indian + 25 US stocks,
  with duplicate animation copies hidden from assistive technology. It is not live.
- Build: `npm run build` → `dist`. The postbuild script emits `index.html`,
  `cases.html`, and `members.html` from one Vite shell plus a custom `404.html`.
  Pages serves extensionless routes. `wrangler.jsonc` alternatively configures
  Workers static assets with `404-page` handling; neither path runs Express.
- `src/config/site.js` is the route/site/SEO source of truth. The sitemap lists all
  three canonical routes. `kcf-social-card.png` is generated by the checked-in
  PowerShell script. Instagram URLs are normalized and included in Organization
  `sameAs`; the Instagram bio backlink must be managed in the Instagram account.
- `public/_headers` exists. `public/_redirects` does not exist or need to exist.
- `server/` is optional legacy Express on port 3001. There is no Vite `/api` proxy.
  `server/test-ticker.js` still assumes the old port-5173 proxy; it is not a current test.
- Providers use Yahoo/Finnhub, caching and stale fallbacks. API is not hardened for
  public deployment. See `docs/deployment.md`; never expose provider keys in the frontend.

## Validation and maintenance

- Run `npm run lint`, `npm test`, `npm run build` after changes.
- `.github/workflows/ci.yml` runs those same checks on pull requests, pushes to
  `main`, and manual dispatch. It is validation-only: Cloudflare Pages remains the
  sole deployment owner and the workflow must not acquire deployment secrets.
- `docs/continuous-integration.md` explains the CI stages, failure workflow, and the
  manual branch-protection setup for future maintainers.
- `tests/dom-contract.test.js` covers routed SSR markup and crawlable internal links.
  `tests/seo-files.test.js` covers the metadata registry, JSON-LD, robots and sitemap.
  Browser checklist and limitations: `docs/testing.md`.
- `tests/globe-stand.test.js`: three geometry/asset checks. Stand
  alignment was visually checked on desktop/mobile in the original mounted version.
- `tests/radar-layout.test.js` adds four checks for B containment, third-ring sizing,
  collapsed stand registration and main-band baseline alignment. The complete suite
  currently contains 19 tests.
- Large Three.js chunk warning is expected; dynamic import does not make that chunk small.
- Update this map and relevant docs whenever composition, data ownership, deployment
  or DOM contracts change. Check `git status` and preserve unrelated working edits.
