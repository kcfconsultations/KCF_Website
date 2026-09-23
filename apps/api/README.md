# API development

The API uses feature modules. `src/app.ts` composes Express middleware and routers;
`src/index.ts` owns the HTTP listener, database/auth connections, background worker
startup, and process shutdown. Import `createApp` in tests without starting workers
or opening a port.

## Structure

```text
src/
  app.ts
  index.ts
  config/
    env.ts                     Environment loading and validation
  http/
    admin.routes.ts            Authenticated feature composition
    public.routes.ts           Public feature composition and cache policy
    health.routes.ts           Liveness and database readiness
    middleware/                Request IDs, origin policy, JSON errors, 404s
  modules/
    administrators/            Invitations and administrator access
    audit/                     Owner-only activity log
    auth/                      Better Auth, actor types, authentication, permissions
    content/                   Public reads, drafts, publication, history, lifecycle
    dashboard/                 Admin overview
    inquiries/                 Public submissions and admin management
    jobs/                      Job management, outbox delivery, retention
    media/                     Uploads, metadata, references, deletion
    simulators/                Server-side answer evaluation
    ticker/                    Quotes, market hours, stock providers
  integrations/
    cloudinary.ts              Configured media client
    gmail.ts                   Transactional mail transport
    turnstile.ts               Challenge verification
  shared/
    csv.ts                     CSV escaping
    security.ts                IP hashing and database rate limits
    validation.ts              Shared request primitives
  workers/
    background.ts              Outbox and retention scheduling
```

## Where changes belong

- Put an endpoint in its feature's `*.routes.ts`. Use `*.public.routes.ts` and
  `*.admin.routes.ts` when a feature serves both audiences. Router paths are
  relative to `/api/v1/public` or `/api/v1/admin`; mount the feature once in the
  corresponding `http/` router.
- Put reusable domain operations and multi-step workflows in `*.service.ts` next
  to the routes. Simple endpoint-specific queries can stay with their handler.
  Keep related writes, audit records, and queued jobs in one database transaction.
- All admin features inherit authentication from `http/admin.routes.ts`.
  Use `requireOwner` from `modules/auth/authorization.ts` for owner-only operations.
  Services also enforce permissions when they can be called outside HTTP.
- Keep provider setup and transport in `integrations/`. The ticker's stock
  providers stay inside the ticker feature because no other feature uses them.
- Shared payload schemas belong in `packages/contracts`; database schema,
  migrations, seed data, and the query/transaction API belong in `packages/db`.
- Use explicit module imports with `.js` extensions so both TypeScript development
  and compiled Node ESM execution resolve correctly. Avoid importing `app.ts` or
  `index.ts` from features and avoid compatibility barrels that hide ownership.

## Middleware and runtime contracts

Order matters: security headers → request ID/origin checks → CORS → auth abuse
protection and Better Auth → JSON parser → health/public/admin routers → 404 →
error handler. Better Auth must receive the original request stream before JSON
parsing. Public reads retain their CDN cache policy; public writes, admin responses,
and errors are `no-store`.

Database, authentication, and challenge verification dependencies are passed into
router factories. Background schedules start only from `index.ts` and return a
stop function for shutdown. `config/env.ts` loads the repository-root `.env` from
both source and compiled locations, independent of the working directory.

## Commands

Run from the repository root:

```sh
npm run server                 # API development
npm run typecheck
npm run lint
npm test                       # Includes PostgreSQL integration tests
npm run build -w @kcf/api
npm start                      # Run the compiled API
```

Existing tests live in `tests/backend*.test.ts`, with real-session browser coverage
in `tests/e2e/admin.spec.ts`. See [testing](../../docs/testing.md) for database setup
and [architecture](../../docs/architecture.md) for endpoint and data contracts.
