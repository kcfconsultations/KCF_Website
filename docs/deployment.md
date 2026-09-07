# Deployment and legacy API

## Static frontend

```sh
npm ci
npm run lint
npm test
npm run build
npm run preview
```

Publish `dist/`, not source or `server/`. Vite copies `public/` assets. No frontend
secrets/environment variables are required.

Cloudflare Pages settings: repository root, `npm run build`, output `dist`.
The build creates `index.html`, `cases.html`, and `members.html`; Cloudflare serves
them as `/`, `/cases`, and `/members`. A top-level `404.html` gives unknown paths a
real 404 response rather than a soft-404 homepage. `wrangler.jsonc` describes the
alternative Workers static-assets path at `./dist`, with `404-page` handling and
automatic extensionless HTML routing. Neither deployment runs Express. Wrangler is
not installed as a project dependency.

`public/_headers` configures immutable caching for hashed `/assets/*` and basic
content-type/referrer headers. There is no `public/_redirects`: route documents are
real static assets, so a wildcard SPA rewrite is unnecessary and would weaken 404
handling. The commands above do not deploy anything.

`src/config/site.js` is the canonical route/SEO registry. The build-time route script
derives every static HTML shell from Vite's built `index.html`, so hashed assets remain
shared. Keep route paths in that registry, React `Routes`, the sitemap, and tests in
sync when adding a page.

Three.js is dynamically imported, but its chunk currently exceeds Vite's 500 kB
warning threshold. A successful build can include this warning.

## Optional legacy stock API

The frontend ticker does not fetch from this service. Running both processes does
not reconnect it: `vite.config.js` has no `/api` proxy.

Optionally copy `.env.example` to `.env`, configure `PORT` (default 3001) and
`FINNHUB_API_KEY` if desired, then run `npm run server`.

| Endpoint on `http://localhost:3001` | Response |
| --- | --- |
| `/api/health` | Status, timestamp, uptime |
| `/api/market-status` | NSE/US session information |
| `/api/stocks/indian` | Indian market status and up to 25 quote records |
| `/api/stocks/us` | US market status and up to 25 quote records |
| `/api/stocks` | Combined quotes, counts and both market statuses |

Stock endpoints accept `?force=true` to bypass caching. Providers cache for 20
seconds during open sessions and 120 seconds otherwise. Indian quotes use Yahoo;
US quotes can use Finnhub with Yahoo fallback. Failures can yield cached stale
values or zero-price records with errors. An in-flight fetch can return an empty
initial cache; do not assume all responses contain 50 records.

Market hours use timezone/weekday calculations, not exchange-holiday calendars.
The API has permissive CORS and no authentication/rate limiting: it is local legacy
tooling, not a hardened public service. Never expose provider keys in `VITE_*`
variables or commit `.env`.

`server/audit-ticker.js` forces provider requests through port 3001.
`server/test-ticker.js` still assumes the old Vite `/api` proxy on port 5173 and is
stale. Neither belongs to `npm test`; both require API/network access and do not
verify the current static ticker.
