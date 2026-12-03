# KCF Isolated Event Microsite (`apps/web/src/features/event/`)

This directory is an **isolated, swappable microsite boundary** mounted at `/event` (and `/event/*`).
It is designed so every new KCF event or recruitment campaign can scrap and rebuild everything
inside this folder without touching public, CMS, or task workspace routing.

## Stable Host-to-Event Contract

Only two files in this folder are referenced from outside `apps/web/src/features/event/`:

1. **`EventApp.jsx`** (default export): Mounted by `apps/web/src/app/App.jsx` whenever
   `isEventPath(pathname)` matches `/event` or `/event/*`. Owns its own `<Routes>`.
2. **`event.manifest.js`** (pure JS, no React/JSX): Imported by
   `apps/web/scripts/generate-static-routes.mjs` to emit `dist/event.html` and
   `dist/event/<subroute>.html` for Cloudflare Workers static asset hosting (`404-page` mode).

## Replacing This Event With a New Front

1. Delete or replace any files inside `apps/web/src/features/event/` except keep the two exports above.
2. Update `eventRouteManifest` in `event.manifest.js` with the new event's `title`, `description`,
   `robots` (`"index, follow"` when ready to go public), and `subroutes` (for example `["dashboard"]`).
3. Keep all styles scoped under `.kcf-event` so no rules leak into `.public-site` or `.kcf-member`.
4. Run `npm run lint`, `npm test`, and `npm run build:web`.

## Dashboard & Backend Integration

- `/event/dashboard` and `/event/dashboard/login` are registered in `event.manifest.js` and `EventApp.jsx`
  (rendering `pages/EventDashboardPage.jsx` and `pages/EventDashboardLoginPage.jsx`).
- Applicant intake and operations console requests are isolated in `services/recruitment-client.js`,
  backed by `/api/v1/event-auth/*`, `/api/v1/public/events/*`, and `/api/v1/events/*`.
