# Architecture and ownership

Last checked against working source: 2026-09-04.

## Runtime composition

```text
index.html → src/main.jsx (StrictMode) → App.jsx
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

App owns the selected page, introduction phase, contact visibility, and event-form
URL. Navigation scrolls to the top and focuses main. `about` and `focus` IDs are
preserved; “Meet KCF” scrolls to `focus`. There is no router/history integration,
global store, authentication, database, or persistence layer.

## Component responsibilities

All component filenames below are under `src/components/`.

| Source | Owns |
| --- | --- |
| `Navbar.jsx` | Desktop/mobile navigation, active page and mobile disclosure |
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
- `src/App.css` and starter Vite/React SVGs are retained but not imported by the app.

## Retained but not mounted

`CaseStudies`, `CaseSimulator`, `FrameworkExplorer`, and `ImpactMetrics` are older
standalone components outside the active App composition. Editing `CaseSimulator`
does not change the active Cases simulator. Their content is separate and can differ.
Do not re-enable them or archived designs without a product decision. There is no
`JoinModal.jsx` in the current source.

`.agents/input/` contains historical designs/backups and is ignored by Git.
`server/` is independent legacy tooling; see [deployment.md](deployment.md).
