# Testing strategy

The repository uses layered verification. No single suite proves production
readiness; local automation, Workers compatibility, generated output, and live
provider smoke tests cover different boundaries.

## Prerequisites

1. Install dependencies with `npm ci`.
2. Start PostgreSQL with `docker compose up -d`.
3. Copy `.env.example` to `.env`.
4. Apply migrations and base seed data.
5. Install Chrome for Playwright when needed:

   ```sh
   npx playwright install chrome
   ```

`TEST_DATABASE_URL` must point to a non-production PostgreSQL server where the
test process can create and drop databases.

## Recommended local sequence

```sh
npm run lint
npm run typecheck
npm test
npm run test:worker-runtime
npm run test:e2e
npm run build
npm run test:build
npm audit
```

Run the browser suite and production build sequentially. Both interact with the
generated public-content snapshot; running them together can reload the active
browser test.

## Suite matrix

| Command                       | Boundary                           | Main coverage                                                                        |
| ----------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------ |
| `npm run lint`                | Static source                      | JavaScript/TypeScript correctness and repository lint policy                         |
| `npm run typecheck`           | Static source                      | API, database, contract, scripts, and test types                                     |
| `npm test`                    | Node and PostgreSQL                | Domain rules, HTTP composition, DOM/SEO behavior, geometry, email transport fixtures |
| `npm run test:worker-runtime` | Local workerd                      | Worker fetch, Hyperdrive readiness, and scheduled handlers                           |
| `npm run test:e2e`            | Real Chrome, Vite, API, PostgreSQL | Public and administrative browser workflows                                          |
| `npm run build`               | Production build                   | Public snapshot, Vite bundle, static routes, and API compilation                     |
| `npm run test:build`          | Generated files                    | Route HTML, metadata, sitemap, admin fallback, and real 404 behavior                 |
| `npm audit`                   | Dependency metadata                | Known dependency vulnerabilities requiring human review                              |

## Database integration tests

Database tests use real PostgreSQL, not an in-memory substitute. Each suite
creates an isolated `kcf_test_*` database and drops it afterward.

Coverage includes:

- schema and base-seed validation;
- invitation expiry and account access;
- owner/editor authorization;
- draft isolation and optimistic-concurrency conflicts;
- publish, unpublish, rollback, archive, restore, deletion, and audit history;
- member and simulator privacy behavior;
- inquiry persistence, deduplication, and rate limiting;
- outbox leases, retries, permanent failure, retention, and provider IDs;
- media reference protection;
- CSV export; and
- market-provider failure behavior.

Never set `TEST_DATABASE_URL` to production. The test harness requires database
creation permission and is intentionally destructive within its generated test
databases.

## HTTP and transport tests

`tests/backend-http.test.ts` verifies Hono composition with injected
dependencies:

- authentication across administrator features;
- exact-origin and CORS behavior;
- Better Auth access to the original request stream;
- health endpoints;
- body parsing and size handling; and
- JSON 404/error behavior.

Gmail tests use injected HTTP fixtures. They verify MIME encoding, header
injection rejection, token refresh and caching, error redaction, retry
classification, invitation suppression, recipient selection, Reply-To, and
provider-message persistence. Unit tests do not require Gmail credentials and
must not send real mail.

## Browser tests

Playwright runs one worker against:

- Vite on `127.0.0.1:5175`; and
- the test API on `127.0.0.1:3011`.

The suite uses real Better Auth database sessions and signed cookies. Turnstile
is the only external challenge fixture; there is no production authentication
bypass.

Browser coverage includes content publication, event-action enablement, member
visibility, simulator evaluation, inquiry management, administrative
permissions, inline media upload retries, invitation lifecycle, job retry, dedicated login
routing, validated OAuth return targets, sign-out return preservation, session
rejection, unsaved-work protection, and mobile overflow.

`npm run test:web-worker-runtime` starts the built web application through
Wrangler's static-assets runtime. It verifies direct public routes,
`/admin/login`, registered admin deep links, canonical `.html` redirects, and
the true public and admin 404 responses. This test is required because Vite's
development fallback does not model Cloudflare's HTML canonicalization behavior.

Screenshots and traces under `test-results/` are diagnostics, not committed
documentation or pixel-baseline assertions.

## Live provider boundaries

Automated tests do not prove:

- Google identity exchange;
- a real Turnstile widget and hostname;
- Cloudinary upload, metadata, and deletion;
- Gmail inbox delivery;
- Cloudflare custom domains and scheduled triggers;
- Neon backups and restoration; or
- market-data licensing and production quotas.

Exercise those boundaries during staging or production smoke tests with
controlled accounts and data.

## Release smoke checklist

### Platform

- API liveness and readiness succeed.
- Unknown API routes return a JSON 404.
- The homepage, direct public routes, `/admin`, and a true unknown route behave
  correctly over HTTPS.
- `/admin`, `/admin/login`, and `/admin/dashboard` return the administration
  shell directly without a redirect loop.
- Cookies are Secure and HTTP-only; CORS allows only the intended origin.
- Built JavaScript contains no secrets.

### Authentication and authorization

- An uninvited Google account cannot complete administrator sign-in.
- An invited owner and editor can sign in with the exact invited address.
- A signed-out protected deep link reaches `/admin/login` once and returns to
  the same registered route after OAuth; invalid return targets fall back to
  `/admin/dashboard`.
- Expired/revoked invitations and disabled accounts fail.
- Editor restrictions and owner-only actions are enforced by the API.
- Forged and revoked sessions fail.

### Content lifecycle

- A saved draft does not alter public content until publication.
- Concurrent stale saves produce a conflict.
- Writer and publisher attribution remain distinct in history and absent from
  public payloads.
- Archive removes the live publication; unarchive re-enables editing without
  republishing.
- The first owner deletion removes public content while retaining read-only
  history; a second deletion permanently removes the entry and its revisions.
- Restoring a deleted entry re-enables editing without republishing.
- Publishing triggers runtime content refresh and queued static metadata update.

### Public behavior

- Event disabled means no event anchor in desktop navigation, mobile navigation,
  pages, calls to action, or footer.
- Event enabled uses the configured HTTPS destination.
- API loss retains safe fallback content while event, inquiry, and simulator
  actions fail closed.

### Inquiries and jobs

- A real inquiry appears in PostgreSQL and Admin before mail delivery.
- Administrator and visitor messages reach controlled mailboxes.
- Provider failure leaves retryable jobs rather than losing the inquiry.
- Cron processing recovers a pending or stale-leased job.

### Media

- Inline upload failures preserve the prior field value and allow the same file
  to be retried.
- JPEG, PNG, WebP, and AVIF uploads complete and metadata is verified.
- SVG and files over 10 MB are rejected.
- Publication requires alt text where media is used.
- Retained revision references prevent deletion.

### Build and SEO

- Canonical URLs, social metadata, structured data, sitemap, and route HTML use
  the production origin.
- `/admin/login` and every registered `/admin/<section>` route load the
  administration entry and are not indexed; unknown admin routes serve the
  generated 404.
- A true unknown public route serves the generated 404.
- A content publication that changes metadata produces a successful frontend
  deployment.

Do not mark production acceptance complete until the applicable live checks have
been observed with the deployed configuration.
