# Codex Memory Map

Updated from working source on 2026-09-17. Read this with `README.md` and `docs/`;
repository files are the shared project context, not a transcript of CLI sessions.

## Collaboration preference

- Keep this project memory map and relevant docs current whenever implementation,
  ownership, deployment, or operational behavior changes. This repository-scoped
  note is the durable context available to future agents working on this project.

## Project shape

- Node 24 npm workspaces: apps/web (React/Vite), apps/api (Express 5 TypeScript),
  packages/contracts (Zod), packages/db (Drizzle/PostgreSQL), infra (local PG17).
- Routes: /, /cases, /members, /connect and /admin/*. No member login/private portal.
- Versioned PostgreSQL CMS is authoritative. Public business content comes from
  lib/content.jsx; checked-in published-seed.json is a redacted outage fallback.
- Intro sequence remains loading_rupee → logo_fade → interactive. It is a timed
  animation, not measured network loading. Preserve callbacks/timer cleanup.
- EventAction centrally enforces site-settings.eventCta and fails closed on API
  outages. Disabled event anchors must be absent, including mobile and dialogs.

## Active component map

- Shared: `Navbar`, `Footer`, `ModalDialog`, `ContentProvider`.
- Home: `Hero` → `RadarVisual`, `KineticKcfMarquee`, `PillarsGrid` →
  `PillarDetailModal`, `CallToAction`. `ImpactMetrics` is NOT mounted.
- Cases: CasesPage simulator/archive and StockTickerBanner. Correct answers stay
  in private DB revisions; evaluate against the current published revision API.
- Members: real published profiles with search/type/team filters and empty state.
- Connect: persisted inquiry form with Turnstile, consent, deduplication and outbox.
- Admin: plain functional Google-only invited owner/editor CMS with revisions,
  media, inquiries, invitations/access, audit and outbox retry screens.
- `RadarVisual` contains the current dynamic Three.js globe, hover hotspots and tilt;
  `/world-map.png` is its texture. Preserve scene disposal, pointer handling and
  existing visual work when editing semantics. `/kcf-logo.png` is the shared brand asset.
- The hero monogram's C is now `apps/web/public/globe-stand.png`, copied unchanged from the
  supplied transparent stand image in `.agents/input/`. `apps/web/src/lib/globeStandGeometry.js`
  calibrates its two bearing contacts, crop, globe center/radius and orthographic camera.
  Keep the axle fixed; drag/wheel/autospin rotate only around it. Collapsed mounting
  remains calibrated to the stand. Expansion now deliberately detaches the globe:
  `apps/web/src/lib/radarLayout.js` defines ring A, ring B (16px inset), and the third ring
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
- `apps/web/src/App.css` and starter SVGs are not imported. `.agents/input/` holds ignored
  historical backups/designs, not authoritative source.
- Newsletter and the old ContactModal are removed. Inquiries are real and persisted.
- Unsupported seeded claims are marked needsReview; no member profiles are invented.
- WebGL keyboard alternatives and full reduced-motion/contrast review remain open;
  this structural refactor is not a complete accessibility certification.

## Hosting and API

- Cloudflare Pages web + always-on paid Render API/worker + Neon PostgreSQL.
  Cloudinary handles signed raster uploads; Resend transactional emails.
  R2 is documented only as a future alternative.
- Local: docker compose up -d, npm run db:migrate, db:seed, dev:all. Vite5173
  proxies /api to API3001. Bootstrap owner through admin:invite after configuring
  Google. No development auth bypass. Live provider credentials are not committed.
- Runtime publications are atomic, optimistic-version checked and audited.
  Browser content refreshes every 30 seconds/on focus; public CDN freshness is short.
- Builds fetch PUBLIC_API_URL if set, fail if it is unavailable, and regenerate
  enabled route HTML, sitemap, OG/JSON-LD, headers and a redacted fallback bundle.
  Publication queues a Pages deploy hook; remote build completion is not inferred
  from successful hook delivery.
- Only /admin and /admin/* rewrite to admin.html. Keep real unknown-public-route 404.
- Same-site custom frontend/API domains are required for secure Lax admin cookies.
- Legacy server/ was removed; stock adapters live under apps/api with stale fallback.
- Read docs/deployment.md and .env.example for all credentials, setup, backup,
  retention and launch requirements. Production/provider smoke checks still need
  actual Google/Cloudinary/Resend/Cloudflare/Render environment access.

## Validation and maintenance

- Run lint, typecheck, npm test, test:e2e, build and test:build. PostgreSQL integration
  tests create/drop isolated kcf_test_* databases; never use production for tests.
- CI adds PG17, migrations/seed and Chrome. It validates only, never deploys.
- 42 unit/integration/DOM/geometry tests, two browser workflows and three static
  build checks were passing when this map was updated.
- Browser fixtures use real signed Better Auth sessions and a mocked external
  Turnstile challenge, not a production authentication bypass. Real provider
  delivery/login remain documented release checks.
- Geometry and radar-layout tests protect the original calibrated visuals.
- Optional `npm run db:demo` seeds clearly labelled fictional local fixtures across
  content, members/teams, revision history, inquiries, media and an expired invite.
  It is idempotent and localhost-only. Demo outbox jobs cannot deliver real emails;
  demo-local media are bundled files, not Cloudinary uploads. Standard db:seed
  still contains no fabricated member profiles. Never promote demo data to production.
- Large Three.js chunk warning is expected; dynamic import does not make that chunk small.
- Update this map and relevant docs whenever composition, data ownership, deployment
  or DOM contracts change. Check `git status` and preserve unrelated working edits.
