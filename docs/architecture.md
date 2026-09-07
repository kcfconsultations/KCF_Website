# Architecture and ownership

Last checked against working source: 2026-09-07.

## Runtime composition

```text
index.html → src/main.jsx (StrictMode + BrowserRouter) → App.jsx
  ├─ RupeeLoader → LogoIntroSequence → interactive phase
  ├─ Navbar
  ├─ main#main-content
  │   ├─ Home: Hero → RadarVisual
  │   │        KineticKcfMarquee
  │   │        PillarsGrid → PillarDetailModal → ModalDialog
  │   │        CallToAction
  │   ├─ Cases: CasesPage → StockTickerBanner
  │   │          ├─ simulator
  │   │          └─ archive
  │   └─ Members: MembersPage (coming-soon preview)
  ├─ Footer
  └─ ContactModal → ModalDialog (portal to document.body)
```

React Router owns the selected route: `/`, `/cases`, or `/members`. App owns the
introduction phase, contact visibility, and event-form URL. Route changes scroll to
the top and focus main; browser Back/Forward and direct loading are supported.
`about` and `focus` remain home-page IDs; “Meet KCF” returns to `/#focus`. Connect is
intentionally a dialog without a URL. There is no global store, authentication,
database, or persistence layer.

`src/config/site.js` is the single registry for routes, canonical site identity, and
per-route metadata. `RouteSeo` updates the document head after client navigation;
`scripts/generate-static-routes.mjs` uses the same registry to emit route-specific
HTML shells at build time. This separation keeps future backend or SSR migration
isolated from the page components.

## Component responsibilities

All component filenames below are under `src/components/`.

| Source | Owns |
| --- | --- |
| `Navbar.jsx` | Crawlable desktop/mobile route navigation and mobile disclosure |
| `Hero.jsx` | Home heading, introduction, Meet KCF action and visual |
| `RadarVisual.jsx` | WebGL globe, map texture, hotspots/tooltips, tilt, expansion and Three.js cleanup |
| `PillarsGrid.jsx` | Four pillar definitions, decorative spotlight and selected pillar |
| `PillarDetailModal.jsx` | Pillar description, highlights, timeline and Join action |
| `ModalDialog.jsx` | Native modal, Escape, focus containment/return, body scroll lock and portal |
| `CasesPage.jsx` | Filters, scenario selection, decisions, scoring, evaluation and archive rendering |
| `StockTickerBanner.jsx` | Static 25 Indian + 25 US quotes and repeated animation track |
| `MembersPage.jsx` | Directory/Network/Work preview and illustrative network controls |
| `ContactModal.jsx` | Audience preview, email copy, social links; not an inquiry form |
| `Footer.jsx` | Navigation/contact links and local-only newsletter demo |
| `RouteSeo.jsx` | Title, canonical, social metadata and JSON-LD after client navigation |
| `KineticKcfMarquee.jsx` | Strategy ribbon with accessible duplicate suppression |
| `RupeeLoader.jsx`, `LogoIntroSequence.jsx` | Timed visual intro, not measured network/asset loading |

## Case content and state

`src/data/cases.js` owns the active page's content independently of UI markup.
`simulatorCases` entries contain `id`, `client`, `industry`, `difficulty`, `problem`,
and `steps`. Each step contains `question` and `options`; each option has `text`,
`correct`, and `feedback`. Exactly one option per step must be correct.

An answer locks the decision and increments score only when correct. Next advances
and clears the selection; completing shows evaluation and confetti. Retry or scenario
switch resets all simulator state. Filters preserve it; leaving Cases unmounts it.
Answers are shipped to the browser: this is practice, not a secure exam.

`caseStudies` entries contain `id`, `title`, `client`, `industry`, `metric`,
`overview`, `tags`, and `impact`. Keep domain IDs stable when editing copy.

## Styling and assets

- Tailwind is integrated through `@tailwindcss/vite` in `vite.config.js`.
- `src/index.css` owns global fonts, focus/skip-link/dialog styles, motion utilities,
  grid backgrounds, glow effects and scrollbar styling.
- `index.html` loads Google Fonts with local fallbacks.
- `/kcf-logo.png` is used throughout. The current globe loads `/world-map.png`;
  `public/world-map.svg` is available but not the active texture.
- `/kcf-social-card.png` is the 1200×630 Open Graph/Twitter preview; regenerate it
  after brand changes with `scripts/generate-social-card.ps1`.
- The hero's C uses the supplied transparent image, copied without alteration to
  `public/globe-stand.png`. `src/lib/globeStandGeometry.js` records the 1254-pixel
  artwork coordinates: main C-band bounds y=190–1110 (excluding the knob/bracket),
  bearing contacts (678, 401) and (720, 925), a 3-pixel overlap
  under the connector caps, and the crop/framing ratios. The globe uses an
  orthographic camera, a fixed tilted axle parent, and a spinning child. The image
  aligns the globe to both caps while collapsed. Drag/wheel change axial rotation.
  Recalibrate these coordinates if the stand artwork changes.
- `src/lib/radarLayout.js` defines the outer ring A, ring B (16px inset), and the
  third background ring (40px inset).
  K/F and the main C band's outer top/bottom edges share a height of 27% of A's
  diameter and fit inside B. The PNG is scaled by that band, not its image bounds;
  its knob and lower hardware protrude naturally. K/F width is 20% of A's diameter.
  The full name is 11px on mobile and 12px from the small breakpoint. The live canvas
  is a sibling of the static mark, positioned in the same ring coordinate space.
  Expansion uses `collapsed → centering (560ms) → expanded (1100ms growth)` with a
  CSS transform scale and symmetric ease-in-out curve; the globe's target diameter
  is exactly the third ring's diameter. The canvas increases its internal render
  resolution during that transform, preserving globe detail. Data pins, halos and
  hover details remain available in both collapsed and expanded states. Tooltip cards
  are fixed-width, unscaled overlays constrained to the radar viewport. The monogram,
  full name and three badges fade and contract independently, while the grid, rings and radar sweep remain
  intact. An opaque sphere under the map blocks background bleed-through; canvas
  space outside the globe remains transparent. Click/Escape reverses through `shrinking` before returning
  to the stand. The card/rings keep their dimensions and the canvas is not remounted.
- `src/App.css` and starter Vite/React SVGs are retained but not imported by the app.

## Retained but not mounted

`CaseStudies`, `CaseSimulator`, `FrameworkExplorer`, and `ImpactMetrics` are older
standalone components outside the active App composition. Editing `CaseSimulator`
does not change the active Cases simulator. Their content is separate and can differ.
Do not re-enable them or archived designs without a product decision. There is no
`JoinModal.jsx` in the current source.

`.agents/input/` contains historical designs/backups and is ignored by Git.
`server/` is independent legacy tooling; see [deployment.md](deployment.md).
