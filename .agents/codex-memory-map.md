# Codex Memory Map

## Project Shape

- Vite React single-page app; entry is `src/main.jsx`, app shell is `src/App.jsx`.
- Navigation is state-based (`home`, `cases`, `members`) rather than URL-route based.
- Styling is Tailwind CSS v4 via `@tailwindcss/vite`; global utilities live in `src/index.css`.
- Public static assets are under `public/`; `/kcf-logo.png` is used throughout the UI.
- `server/` is legacy Express stock ticker tooling and is not needed for static deployment.

## Main UI

- `Navbar.jsx`, `Footer.jsx`, `JoinModal.jsx`, and `ContactModal.jsx` are shared across views.
- Home view composes `Hero`, `KineticKcfMarquee`, `PillarsGrid`, `ImpactMetrics`, and `CallToAction`.
- Cases view is mostly self-contained in `CasesPage.jsx` and embeds `StockTickerBanner`.
- Members view is self-contained in `MembersPage.jsx`.
- Older standalone components `CaseStudies.jsx`, `CaseSimulator.jsx`, and `FrameworkExplorer.jsx` are currently not imported by `App.jsx`.

## Static Deployment Notes

- `StockTickerBanner.jsx` now uses a bundled 50-symbol static snapshot and makes no network/API call.
- `vite.config.js` has no `/api` proxy, so production and local dev do not assume a backend.
- Cloudflare Pages settings: build command `npm run build`, output directory `dist`.
- `public/_redirects` is copied into `dist` for SPA fallback; `public/_headers` is copied for cache/security headers.
