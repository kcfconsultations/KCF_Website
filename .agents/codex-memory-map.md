# Codex Memory Map

Updated from working source on 2026-09-04. Read this with `README.md` and `docs/`;
repository files are the shared project context, not a transcript of CLI sessions.

## Project shape

- React 19 / Vite 8 / Tailwind 4 static frontend. Entry: `src/main.jsx`; shell:
  `src/App.jsx`; global CSS: `src/index.css`. Node 22.12+; verified on Node 24.
- Navigation is local state: `home`, `cases`, `members`. No router/history or persistence.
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

## Markup contract

- Use native semantic HTML. `data-component` identifies boundaries; `data-part`
  identifies useful local regions; `data-page` and domain attributes identify content.
- IDs are for anchors and ARIA relationships, not every layout div. Preserve `about`,
  `focus`, and `main-content`. Details: `docs/ui-conventions.md`.
- Navigation is named `nav` landmarks; active buttons use `aria-current`.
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
- Build: `npm run build` → `dist`. Pages: root directory, build command above, output
  `dist`. `wrangler.jsonc` alternatively configures Workers static assets + SPA fallback.
- `public/_headers` exists. `public/_redirects` does NOT exist; previous map was wrong.
- `server/` is optional legacy Express on port 3001. There is no Vite `/api` proxy.
  `server/test-ticker.js` still assumes the old port-5173 proxy; it is not a current test.
- Providers use Yahoo/Finnhub, caching and stale fallbacks. API is not hardened for
  public deployment. See `docs/deployment.md`; never expose provider keys in the frontend.

## Validation and maintenance

- Run `npm run lint`, `npm test`, `npm run build` after changes.
- `tests/dom-contract.test.js`: seven Node/Vite/React-render checks, no extra test
  dependencies. Browser checklist and limitations: `docs/testing.md`.
- Large Three.js chunk warning is expected; dynamic import does not make that chunk small.
- Update this map and relevant docs whenever composition, data ownership, deployment
  or DOM contracts change. Check `git status` and preserve unrelated working edits.
