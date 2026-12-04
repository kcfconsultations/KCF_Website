# KCF Isolated Event Microsite (`apps/web/src/features/event/`)

This directory is an **isolated, swappable microsite boundary** served at
**`https://recruitment.kcfkiit.in`** (`/` and `/*`) and locally at `/event` (and `/event/*`).
It is designed so an event or recruitment campaign can be cleanly taken down or replaced
without touching public website, CMS, or task workspace code.

## Stable Host-to-Event Contract

Only two files in this folder are referenced from outside `apps/web/src/features/event/`:

1. **`EventApp.jsx`** (default export): Mounted by `apps/web/src/app/App.jsx` whenever
   `isEventRoute(pathname)` matches either `isEventHost()` (`recruitment.kcfkiit.in`)
   or `isEventPath(pathname)` on non-production hosts (`/event`, `/event/*` in local dev).
   On `kcfkiit.in`, `/event` is not emitted and returns a true HTTP `404`.
2. **`event.manifest.js`** (pure JS, no React/JSX):
   - Exports `EVENT_BASE_PATH`, `EVENT_SUBDOMAIN`, `EVENT_PUBLIC_ORIGIN`, `MAIN_SITE_ORIGIN`,
     `isEventHost()`, `isMainSiteHost()`, `getEventBasePath()`, `eventPath()`, and `eventRouteManifest`.
   - Imported by `apps/web/scripts/generate-static-routes.mjs`. When `subdomain` is set, it
     emits only root-level `dist/<subroute>.html` (not `dist/event.html`) so direct refreshes
     on `https://recruitment.kcfkiit.in/dashboard` and `/dashboard/login` work under
     Cloudflare Workers `404-page` mode while `https://kcfkiit.in/event` returns `404`.

## Subdomain Routing & Auth Summary

- **Web hosting (`apps/web/wrangler.jsonc`)**: `recruitment.kcfkiit.in` is attached as a
  `custom_domain: true` route on the `kcf-website` Worker.
- **API CORS & Turnstile (`apps/api/wrangler.jsonc`)**: `ALLOWED_ORIGINS` includes
  `https://recruitment.kcfkiit.in`, which enables CORS, origin checks, Better Auth
  `trustedOrigins`, and backend Turnstile hostname verification.
- **Applicant OAuth redirect (`apps/api/src/modules/events/event-auth.service.ts`)**:
  `buildEventRedirect()` redirects back to `/` when the origin is a `recruitment.*`
  subdomain and `/event` otherwise (e.g. `localhost`).
- **Staff dashboard**: Available at `https://recruitment.kcfkiit.in/dashboard` and
  `/dashboard/login` (and `/event/dashboard*` in local dev).

## Taking Down the Event When Recruitment Ends

Follow this checklist to cleanly remove the event subdomain and page without affecting
the main website (`kcfkiit.in`):

1. **Remove the live banner on `/events`:**
   - In `apps/web/src/features/public-website/pages/events/events-data.js`, set
     `export const LIVE_EVENTS = [];` (the `/events` page automatically switches to the
     standby card).
2. **Detach the subdomain from Cloudflare Workers:**
   - Remove `{ "pattern": "recruitment.kcfkiit.in", "custom_domain": true }` from
     `apps/web/wrangler.jsonc`.
   - Remove `https://recruitment.kcfkiit.in` from `ALLOWED_ORIGINS` in
     `apps/api/wrangler.jsonc`.
   - Remove `recruitment.kcfkiit.in` from the Allowed Hostnames in the Cloudflare Turnstile
     widget (optional cleanup).
3. **Disable subdomain static route emission:**
   - In `apps/web/src/features/event/event.manifest.js`, set `EVENT_SUBDOMAIN = ""` and
     `subdomain: ""` in `eventRouteManifest` (this stops generating `dist/dashboard.html`
     and `dist/dashboard/login.html`).
   - Optionally replace `EventApp.jsx` with a minimal placeholder or redirect to
     `https://kcfkiit.in/events` if you want to remove the recruitment UI completely.
4. **Close registration in the database (if keeping API routes intact):**
   - Set `registration_open = false` on the campaign row in `event_campaigns` (so direct
     API calls to `POST /api/v1/event-applicant/:slug/register` are rejected cleanly).
5. **Verify and redeploy:**
   - Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build:workers`.
   - Deploy `apps/api` and `apps/web` (`npm run deploy -w @kcf/api` and `npm run deploy:web`).

## Replacing This Event With a New Front

1. Delete or replace any files inside `apps/web/src/features/event/` except keep
   `EventApp.jsx` and `event.manifest.js`.
2. Update `eventRouteManifest` in `event.manifest.js` with the new event's `title`,
   `description`, `robots`, `subdomain`, and `subroutes`.
3. Keep all styles scoped under `.kcf-event` so no rules leak into `.public-site` or
   `.kcf-member`.
4. Run `npm run lint`, `npm test`, and `npm run build:web`.
