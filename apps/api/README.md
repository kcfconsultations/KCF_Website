# API application

`apps/api` contains the KCF HTTP API, PostgreSQL/Drizzle persistence layer,
migrations, operational database scripts, and scheduled job runtime. The
application uses Hono v4 and Web `Request`/`Response` APIs so the exact same
composition runs in a Cloudflare Worker and through `@hono/node-server` for
local development and integration tests.

## Entry points

| File              | Responsibility                                                               |
| ----------------- | ---------------------------------------------------------------------------- |
| `src/app.ts`      | Runtime-neutral Hono middleware, router mounts, and global error mapping     |
| `src/uow.ts`      | `UnitOfWork` and repository composition boundary backed by Drizzle ORM       |
| `src/worker.ts`   | Cloudflare `fetch` and `scheduled` handlers using Hyperdrive                 |
| `src/app.node.ts` | Hono-to-Node HTTP adapter (`@hono/node-server`)                              |
| `src/index.ts`    | Local Node database pool, `UnitOfWork`, auth, server, and shutdown lifecycle |

Production traffic uses `src/worker.ts`. The Node entrypoint exists for local
development, Supertest, and Playwright; it is not a separate API implementation.

## Structure

```text
drizzle.config.ts
db/
  migrations/         (SQL migrations — outside src/ so never bundled into the Worker)
scripts/
  demo.ts             (fictional localhost-only CMS & task fixture seeding)
  invite.ts           (bootstrap owner invitation CLI)
  migrate.ts          (CI/local migration runner against DIRECT_DATABASE_URL)
  seed.ts             (idempotent base CMS seeding)
  test-worker-runtime.mjs
src/
  app.ts
  app.node.ts
  index.ts
  uow.ts
  worker.ts
  config/
    env.ts
  db/
    client.ts         (Node pg.Pool + Hyperdrive request-scoped pg.Client + Drizzle session)
    index.ts
    ports.ts          (Database, Queryable, DrizzleDb, unique-violation normalization)
    schema.ts         (Drizzle PostgreSQL table definitions)
    seed-content.json
  http/
    admin.router.ts
    middleware.ts
    public.router.ts
    responses.ts
    types.ts
  modules/
    administrators/   (administrators.routes.ts, administrators.service.ts, administrators.repository.ts)
    audit/            (audit.routes.ts, audit.service.ts, audit.repository.ts)
    auth/             (auth.routes.ts, auth.service.ts, auth.repository.ts, auth.middleware.ts, authorization.ts, auth.types.ts)
    content/          (content.routes.ts, services/, repositories/)
    dashboard/        (dashboard.routes.ts, dashboard.service.ts, dashboard.repository.ts)
    health/           (health.routes.ts, health.service.ts)
    inquiries/        (inquiries.routes.ts, inquiries.service.ts, inquiries.repository.ts)
    jobs/             (jobs.routes.ts, jobs.service.ts, jobs.repository.ts, jobs.handlers.ts)
    media/            (media.routes.ts, media.service.ts, media.repository.ts)
    settings/         (settings.routes.ts, settings.service.ts; uses content persistence)
    simulators/       (simulators.routes.ts, simulators.service.ts)
    tasks/            (tasks.routes.ts, services/, repositories/)
    ticker/           (ticker.routes.ts, ticker.service.ts, market-hours.ts)
  integrations/
    cloudinary.ts
    gmail.ts
    market-data.ts
    turnstile.ts
  shared/
    csv.ts
    errors.ts
    security.ts
    validation.ts
```

Business modules use strict feature cohesion with uniform naming:

- Top-level HTTP route-group composers in `src/http/` use `*.router.ts`.
- Every feature module in `src/modules/<feature>/` uses `<feature>.routes.ts`,
  `<feature>.service.ts`, and (when the module owns persistence)
  `<feature>.repository.ts`. Content and tasks keep routes at the feature root
  and group their service and repository files under `services/` and
  `repositories/`.
- Runtime Worker code lives under `src/`, while SQL migrations (`db/migrations`)
  and Node/CI-only operational scripts (`scripts/`) sit outside `src/`.

## Dependency rules

1. **Routes (`*.routes.ts`)** own HTTP parsing, status codes, headers, and
   response formatting (`src/http/responses.ts`, `src/shared/validation.ts`).
   Routes never import Drizzle, `pg`, or SQL.
2. **Services (`*.service.ts`)** coordinate domain workflows, authorization, and
   atomic `uow.transaction(...)` boundaries. Services depend on `UnitOfWork`
   repository interfaces (`src/uow.ts`), never raw SQL or database drivers.
3. **Repositories (`*.repository.ts`)** encapsulate all persistence queries via
   Drizzle ORM (`src/db/schema.ts` and `getDrizzle`).
4. **Integrations (`src/integrations/`)** isolate external HTTP/SDK providers
   (Cloudinary, Gmail, Turnstile, Yahoo Finance / Finnhub market data).
5. **Shared (`src/shared/`)** contains technical primitives (`HttpError`
   factories, CSV escaping, IP hashing/rate-limiting, request parameter helpers),
   not feature behavior.
6. Modules do not import another module's routes.
7. Data crossing package or client boundaries uses `@kcf/contracts`
   (`packages/contracts`).
8. Multi-record business changes, audit logs, and outbox jobs commit in a single
   `uow.transaction(...)`.

Better Auth must receive the original `Request` stream before any body-parsing
middleware reads it. Preserve the `content-length` check in
`src/modules/auth/auth.routes.ts` and keep `jsonBodyLimit()` scoped to
`/api/v1/public/*`, `/api/v1/admin/*`, and `/api/v1/tasks/*`.

## Runtime model

The Worker receives `HYPERDRIVE.connectionString` and creates a lazy,
invocation-scoped database session wrapped in a `UnitOfWork`. A request closes
its auth and database resources in `finally`. Transactions (including nested
savepoints) remain pinned to a single client; Hyperdrive manages connection
pooling across invocations.

Successful non-read requests call `waitUntil()` with a small outbox drain.
Scheduled events provide durable recovery:

- the every-minute schedule (`* * * * *`) processes up to 25 pending jobs;
- the hourly schedule (`0 * * * *`) runs retention and cleanup.

Database job state, not `waitUntil()`, is authoritative. Keep outbox handlers,
claiming, retry, and retention under `src/modules/jobs`.

## HTTP composition

The application applies:

- secure response headers;
- request IDs;
- exact-origin checks (`src/http/middleware.ts`);
- credentialed CORS;
- 256 KiB JSON body limits;
- ETags and CDN cache policy for successful public GETs;
- database-backed auth, simulator, and inquiry rate limits; and
- safe JSON error mapping (including `HttpError`, `ZodError`, syntax errors, and
  normalized unique-constraint conflicts).

Administrative endpoints are authenticated once at the `/api/v1/admin` boundary
(`src/http/admin.router.ts`), and task workspace endpoints are authenticated
once at the `/api/v1/tasks` boundary. Feature services enforce owner-only and
creator-scoped permissions where required.

See [HTTP API](../../docs/api.md) for the route inventory.

## Local commands

Run from the repository root:

```sh
npm run server
npm run dev:worker -w @kcf/api
npm run typecheck
npm run lint
npm test
npm run test:worker-runtime
npm run build -w @kcf/api
npm run build:worker -w @kcf/api
```

`server` uses the Node adapter and root `.env`. `dev:worker` uses Wrangler and
the local Hyperdrive connection string. Neither command runs migrations.

## Adding a feature

1. Create or extend a directory under `src/modules/<feature>` with
   `<feature>.routes.ts`, `<feature>.service.ts`, and `<feature>.repository.ts`
   (wired into `src/uow.ts` if the feature owns database queries).
2. Mount `<feature>.routes.ts` through `src/http/public.router.ts`,
   `src/http/admin.router.ts`, or `src/app.ts`.
3. Add shared request/response schemas to `packages/contracts` (`@kcf/contracts`)
   when another workspace consumes them.
4. Add unit/HTTP tests (using in-memory `UnitOfWork` fakes where helpful) and
   PostgreSQL integration tests.
5. Document new configuration, endpoints, scheduled behavior, and operational
   failure modes.

Do not create a permanent timer or a separate background service for API outbox
work. Use the Worker scheduled handler and PostgreSQL-backed job state.

## Security-sensitive changes

Changes to authentication, origin validation, session handling, provider
credentials, upload verification, inquiry abuse controls, or public-data
filtering require:

- negative authorization tests;
- input and output validation;
- safe error review;
- configuration documentation; and
- staging/provider smoke tests when an external boundary changes.

Never log secrets, OAuth tokens, raw visitor IPs, inquiry bodies, or database
connection strings.

## Related documentation

- [Architecture](../../docs/architecture.md)
- [Configuration](../../docs/configuration.md)
- [Testing](../../docs/testing.md)
- [Deployment](../../docs/deployment.md)
- [Operations](../../docs/operations.md)
