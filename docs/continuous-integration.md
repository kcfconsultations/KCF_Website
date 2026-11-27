# Continuous integration and delivery

GitHub Actions workflow `.github/workflows/ci.yml` is the repository's
verification and production deployment authority.

## Triggers

| Event                                    | Behavior                                                 |
| ---------------------------------------- | -------------------------------------------------------- |
| Pull request                             | Full verification; no production deployment              |
| Push to `codex/backend-admin-foundation` | Full verification; no production deployment              |
| Push to `main`                           | Full verification, then path-aware production deployment |
| Manual `workflow_dispatch`               | Full verification; no production deployment              |

Deployment jobs explicitly require a push event on `main`. Clicking **Run
workflow** is useful for verification but does not publish production.

Concurrency is scoped to workflow and ref. A newer run on the same ref cancels
the older in-progress run.

## Job graph

```mermaid
flowchart LR
  Event[GitHub event] --> Changes[changes]
  Event --> Verify[verify]
  Changes --> API[deploy-api]
  Verify --> API
  Changes --> Web[deploy-web]
  Verify --> Web
  API --> Web
```

`changes` determines whether API/shared or web/shared files changed.
`verify` always runs. On `main`, the API deployment is the gate for the web
deployment when both areas change.

## Verification job

The Ubuntu runner provides Node.js 24 and PostgreSQL 17. The job:

1. installs dependencies with `npm ci`;
2. migrates and seeds the CI database;
3. runs lint and TypeScript checks;
4. runs unit, DOM, HTTP, and PostgreSQL integration tests;
5. verifies the API in the local Workers runtime;
6. installs Chrome and runs Playwright;
7. builds the applications and static routes; and
8. verifies generated build output and the web Worker's actual static-asset
   routing.

Browser diagnostics under `test-results/` are uploaded for seven days when
verification fails.

## Path filters

API deployment is considered when these areas change:

- `apps/api` (including `src/db`, `db/migrations`, and `scripts`);
- `packages/contracts`;
- root npm manifests;
- `tsconfig.json`; or
- the workflow itself.

Web deployment is considered when these areas change:

- `apps/web` (including `apps/web/scripts` for public-content and static-route generation);
- `packages/contracts`;
- root npm manifests;
- `tsconfig.json`; or
- the workflow itself.

Documentation and test-only changes still verify but do not deploy. Keep the
filter list aligned with build-time dependencies when adding shared packages or
scripts.

## Production deployment

`deploy-api`:

1. checks out and installs only when an API-related path changed;
2. runs migrations through `DIRECT_DATABASE_URL`;
3. deploys `apps/api/wrangler.jsonc` with the Git commit SHA;
4. polls `/health/ready`; and
5. confirms `/health/release` reports the exact commit being released.

`deploy-web` runs only for web-related changes:

1. builds current public content and static routes using production origins;
2. injects the public Turnstile site key;
3. writes a commit-specific marker into the static build;
4. deploys `apps/web/wrangler.jsonc`; and
5. confirms the commit-specific marker is served through the production domain;
   and
6. requires `/admin`, `/admin/login`, and every generated registered admin
   route to return the noindex administration shell directly with HTTP 200.

A successful Wrangler upload alone is not considered a successful release. The
job remains unsuccessful until the configured production hostname serves the
exact commit from that workflow run. This detects a custom domain attached to a
different Worker, propagation failures, stale production traffic, and broken
administration routing.

Both jobs use the GitHub `production` environment. Required values are listed in
[configuration](configuration.md).

## Repository Actions policy

If GitHub restricts actions to selected publishers or patterns, explicitly allow:

```text
actions/checkout
actions/setup-node
actions/upload-artifact
dorny/paths-filter
cloudflare/wrangler-action
```

The exact versions are defined in the workflow. Review the action source and
release notes before upgrading.

An action-policy rejection occurs before the workflow graph starts and appears
as `Startup failure`. It is a repository configuration problem, not a test
failure.

## Restarting a run

### Ordinary failed job

Open the run and select **Re-run failed jobs**. This preserves successful jobs
when GitHub permits the retry.

### Startup failure

GitHub does not allow retrying a run that never created jobs. After fixing
Actions policy, start a new run:

1. open **Actions**;
2. select **Verify and deploy**;
3. select **Run workflow**;
4. choose the required branch; and
5. start the workflow.

That manual run verifies only. To exercise push-based deployment, merge or push a
new commit to `main` through the normal release process. Do not create meaningless
production commits merely to conceal an unresolved Actions policy problem.

### Missing Run workflow button

Confirm `workflow_dispatch` is present and the workflow file exists on the
default branch. GitHub exposes manual dispatch from the default-branch workflow
definition.

## Maintenance

When changing the workflow:

1. validate YAML and expressions;
2. update path filters for new dependencies;
3. keep migration before API deployment;
4. retain API readiness as the web gate;
5. update the Actions allowlist and this document;
6. verify failure artifacts do not contain secrets; and
7. exercise a non-production branch before relying on `main`.

The package-lock override for the Drizzle tooling dependency must be reviewed
when upgrading `drizzle-kit`; run migration generation and application tests as
part of that upgrade.

## External references

- [Manage repository Actions settings](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository)
- [GitHub workflow-run API](https://docs.github.com/en/rest/actions/workflow-runs)
- [Cloudflare Wrangler GitHub Action](https://github.com/cloudflare/wrangler-action)
