# API development

The API is a Hono application that runs natively in a Cloudflare Worker. The
same routes can run through the Node adapter for local development, Supertest,
and Playwright. `src/app.ts` composes HTTP behavior; `src/worker.ts` owns Worker
`fetch` and `scheduled` events; `src/index.ts` is only the local Node listener.

## Structure and cohesion

```text
src/
  worker.ts                    Cloudflare fetch and cron entrypoints
  app.ts                       Hono composition (runtime-neutral Web APIs)
  app.node.ts                  Node HTTP adapter for local development/tests
  index.ts                     Node connection/listener lifecycle only
  config/env.ts                Typed variables and secret validation
  http/                        Cross-cutting composition and cache policy
  modules/
    auth/                      Better Auth, actors, policies
    content/                   Draft, publish, history, public reads
    inquiries/                 Public submission and admin management
    jobs/                      Routes, outbox repository/handlers/processor, retention
    media/                     Upload, verification and deletion
    administrators/ audit/ dashboard/ simulators/ ticker/
  integrations/               Gmail, Cloudinary and Turnstile transports
  shared/                     Technical primitives with no business ownership
```

`http`, `config`, and `integrations` use layer cohesion because their concerns
are genuinely cross-cutting. `modules` uses feature cohesion: a business change
stays with the capability that owns it. Within a larger feature, route, service,
repository, handler, and processor suffixes make technical responsibility clear.

Dependency rules:

- A route calls its own feature service/repository; modules never import another
  module's routes.
- Repositories own SQL. Multi-write workflows keep their work in one transaction.
- Provider transport belongs in `integrations`; business-specific authorization
  remains in its feature.
- `shared` cannot contain feature behavior.
- Better Auth receives the raw Web `Request` before any JSON body is read.

## Runtime model

The Worker receives a Hyperdrive binding and creates invocation-scoped PostgreSQL
clients. Transactions remain pinned to one client; Hyperdrive owns cross-request
pooling. No migration runs from HTTP or cron.

Successful mutating requests schedule a small outbox drain with `waitUntil`.
`*/1 * * * *` performs durable recovery and `0 * * * *` performs retention.
PostgreSQL remains authoritative through `FOR UPDATE SKIP LOCKED`, stale-lease
recovery, exponential retry, eight-attempt terminal failure, and stable job IDs.

## Commands

Run from the repository root:

```sh
npm run server                   # local Node adapter, loads repository .env
npm run dev:worker -w @kcf/api  # local workerd runtime through Wrangler
npm run typecheck
npm run lint
npm test                         # includes PostgreSQL integration tests
npm run build -w @kcf/api        # Node/test adapter compilation
npm run build:worker -w @kcf/api # Worker compatibility bundle check
```

See [deployment](../../docs/deployment.md), [architecture](../../docs/architecture.md),
and [testing](../../docs/testing.md).
