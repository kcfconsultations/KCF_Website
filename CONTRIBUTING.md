# Contributing

Contributions should preserve the repository's runtime boundaries, data safety,
and deployability. This guide applies to application code, migrations, tests,
configuration, and documentation.

## Before starting

1. Read the [documentation index](docs/README.md).
2. Set up the project with [local development](docs/development.md).
3. Confirm the current branch and working tree.
4. Keep unrelated user or local changes out of the contribution.
5. For security-sensitive work, read [SECURITY.md](SECURITY.md) before opening a
   public issue or pull request.

## Change design

Prefer a focused change with one clear owner:

- public and administration UI belongs in `apps/web`;
- trusted HTTP, authorization, provider, and scheduled behavior belongs in
  `apps/api`;
- shared request and content schemas belong in `packages/contracts`;
- PostgreSQL schema and migrations belong in `apps/api/src/db` and `apps/api/db/migrations`;
- durable outbox work remains in `apps/api/src/modules/jobs`.

Feature modules own business behavior. Cross-cutting folders should contain only
concerns genuinely shared across features.

Document material behavior or operational changes before considering the change
complete.

## Database changes

1. Update `apps/api/src/db/schema.ts`.
2. Run `npm run db:generate`.
3. Review generated SQL and migration metadata.
4. Apply the migration to a local database.
5. Update base seed data only when maintained initial content changes.
6. Add tests for forward migration and affected behavior.

Never modify an already-deployed migration to rewrite history. Never run
`db:demo` against a shared environment. Verify database host and role before
every migration or seed.

## Required verification

Use the smallest relevant checks while developing, then run the complete
sequence before a release-bound pull request:

```sh
npm run lint
npm run typecheck
npm test
npm run test:worker-runtime
npm run test:e2e
npm run build
npm run test:build
```

Run `npm audit` and review results when dependencies change. Provider-facing
changes also require controlled smoke tests described in
[testing](docs/testing.md).

Do not claim a live provider, deployment, or accessibility outcome from local
automation alone.

## Documentation changes

Update the document closest to the behavior:

- setup or daily workflow: `docs/development.md`;
- variables and secret ownership: `docs/configuration.md`;
- components or data flow: `docs/architecture.md`;
- routes or protocol behavior: `docs/api.md`;
- suites or release checks: `docs/testing.md`;
- workflow behavior: `docs/continuous-integration.md`;
- provisioning or release: `docs/deployment.md`;
- health, jobs, incidents, or recovery: `docs/operations.md`;
- frontend semantics: `docs/ui-conventions.md`.

Do not commit completed work plans, temporary investigation notes, generated
reports, screenshots, credentials, or copied provider dashboards as permanent
documentation.

## Pull requests

A pull request should state:

- the problem and intended outcome;
- the affected runtime or feature;
- database, API, configuration, and deployment impact;
- tests run and results;
- live checks not performed; and
- rollback or compatibility considerations when applicable.

Keep commits reviewable. Avoid mixing formatting, large file moves, dependency
upgrades, and behavior changes unless they are inseparable.

## Code review checklist

- Inputs and outputs are validated.
- Server authorization protects every privileged action.
- Secrets and private data cannot reach browser bundles, logs, or public APIs.
- Multi-write operations are transactional.
- Outbox or provider failure cannot lose accepted business data.
- Cache and fallback behavior remain safe.
- Mobile, keyboard, loading, empty, error, and conflict states are considered.
- Tests cover both success and denial/failure paths.
- Documentation and configuration examples match the implementation.
