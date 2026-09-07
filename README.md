# KCF Consulting

Katalyst Consulting Forum's React website: home, a consulting case simulator,
case-study archive, and member/contact previews. The frontend builds to a static
site; it does not require an API or database.

## Start locally

Use Node.js **22.12+** (verified with Node 24) and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, usually port 5173. No environment variables are
needed for the website.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Frontend development with hot reload |
| `npm run lint` | JavaScript, React, and JSX accessibility checks |
| `npm test` | Rendered DOM-contract and case-content tests |
| `npm run build` | Production static files in `dist/` |
| `npm run preview` | Inspect the production build locally |
| `npm run server` | Optional legacy stock API, normally port 3001 |
| `npm run dev:all` | Frontend and legacy API together; does not connect them |

## Current product behavior

- Navigation uses clean client routes: `/`, `/cases`, and `/members`. Browser history,
  direct loading, and refresh are supported. Connect remains a dialog, not a route.
- Home includes a timed introduction, Three.js globe, pillar dialogs, and contact CTA.
- Cases includes two locally scored scenarios and four bundled case studies.
- Members and Connect are intentionally **coming-soon previews**.
- Join buttons open the Google Form configured in `src/App.jsx` in a new tab.
- The ticker is a **50-stock static snapshot**, not live prices.
- Newsletter submission only changes local UI state. It does not save addresses or
  send messages, despite its existing success copy.
- Case outcomes, globe metrics, and alumni claims are hardcoded, not independently
  verified records. Have the content owner review them before publication.

## Project guide

- [Architecture and component ownership](docs/architecture.md)
- [Continuous integration and GitHub Actions](docs/continuous-integration.md)
- [Semantic markup and identification conventions](docs/ui-conventions.md)
- [Verification and browser checklist](docs/testing.md)
- [Static deployment and legacy API](docs/deployment.md)
- [Project memory map](.agents/codex-memory-map.md)

Stack: React 19, Vite 8, Tailwind CSS 4, Lucide, canvas-confetti, and dynamically
loaded Three.js. Installed versions are recorded in `package-lock.json`.

## Deployment

Build and publish `dist/`. The build emits `index.html`, `cases.html`, `members.html`,
and `404.html`; Cloudflare serves the named pages at extensionless URLs. Cloudflare
Pages settings: repository root, build command `npm run build`, output directory
`dist`, no frontend environment variables. `wrangler.jsonc` also describes an
equivalent Workers static-assets deployment with custom-404 handling.
The production frontend does not use `server/`. See the deployment guide for details.
