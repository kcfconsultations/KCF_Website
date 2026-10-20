# API application

`apps/api` contains the KCF HTTP API and scheduled job runtime. The application
uses Hono and Web Request/Response APIs so the same composition runs in a
Cloudflare Worker and through a Node adapter for local development and tests.

## Entry points

| File              | Responsibility                                                           |
| ----------------- | ------------------------------------------------------------------------ |
| `src/app.ts`      | Runtime-neutral Hono middleware, routes, cache policy, and error mapping |
| `src/worker.ts`   | Cloudflare `fetch` and `scheduled` handlers                              |
| `src/app.node.ts` | Hono-to-Node adapter                                                     |
| `src/index.ts`    | Local Node database, auth, server, and shutdown lifecycle                |

Production traffic uses `src/worker.ts`. The Node entrypoint exists for
development, Supertest, and Playwright; it is not a separate API implementation.

## Structure

```text
src/
  app.ts
  app.node.ts
  index.ts
  worker.ts
  config/
    env.ts
  http/
    admin.routes.ts
    health.routes.ts
    public.routes.ts
    types.ts
  modules/
    administrators/
    audit/
    auth/
    content/
    dashboard/
    inquiries/
    jobs/
    media/
    simulators/
    ticker/
  integrations/
    cloudinary.ts
    gmail.ts
    turnstile.ts
  shared/
    csv.ts
    security.ts
    validation.ts
```

Business modules use feature cohesion: a content change stays in `content`, an
inquiry change stays in `inquiries`, and durable job behavior stays in `jobs`.
Cross-cutting HTTP composition, configuration, provider transport, and technical
utilities use layer cohesion.

## Dependency rules

1. Routes own HTTP parsing, status codes, and response shape.
2. Services coordinate business workflows.
3. Repositories and database utilities own SQL and transactions.
4. Provider calls belong in `integrations`.
5. `shared` contains technical primitives, not feature behavior.
6. Modules do not import another module's routes.
7. Data crossing package or client boundaries uses
   `packages/contracts`.
8. Multi-record business changes and their outbox jobs commit in one
   transaction.

Better Auth must receive the original request before a feature handler parses
the body. Preserve that middleware ordering in `src/app.ts`.

## Runtime model

The Worker receives `HYPERDRIVE.connectionString` and opens an
invocation-scoped database client. A request closes its auth and database
resources in `finally`. Transactions remain pinned to one client; Hyperdrive
manages connections across invocations.

Successful non-read requests call `waitUntil()` with a small outbox drain.
Scheduled events provide durable recovery:

- the daily schedule (`0 0 * * *`) processes up to 25 pending jobs;
- the weekly schedule (`0 1 * * SUN`) runs retention and cleanup.

Database job state, not `waitUntil()`, is authoritative. Keep outbox handlers,
claiming, retry, and retention under `src/modules/jobs`.

## HTTP composition

The application applies:

- secure response headers;
- request IDs;
- exact-origin checks;
- credentialed CORS;
- 256 KiB JSON body limits;
- ETags and CDN policy for successful public GETs;
- database-backed auth and inquiry rate limits; and
- safe JSON error mapping.

Administrative endpoints are authenticated once at the
`/api/v1/admin` boundary. Feature routes still enforce owner-only operations
where required.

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

1. Create or extend a directory under `src/modules/<feature>`.
2. Keep the route, service, repository, and feature-specific types together.
3. Mount the route through the appropriate public or administrative router.
4. Add shared request/response schemas to `packages/contracts` when another
   package consumes them.
5. Add domain tests and HTTP composition tests.
6. Document new configuration, endpoints, scheduled behavior, and operational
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
