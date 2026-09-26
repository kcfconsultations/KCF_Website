# Documentation

This directory contains the maintained technical documentation for KCF
Consulting. Documentation is organized by the task a developer or operator is
trying to complete.

## Documentation map

| Document                                            | Audience                      | Purpose                                                                                |
| --------------------------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------- |
| [Local development](development.md)                 | Developers                    | Install, configure, seed, run, and troubleshoot the project locally                    |
| [Configuration reference](configuration.md)         | Developers and operators      | Environment variables, Worker bindings, GitHub settings, and secret ownership          |
| [System architecture](architecture.md)              | Developers and reviewers      | Runtime topology, repository boundaries, data flows, and design invariants             |
| [HTTP API](api.md)                                  | Frontend and API developers   | Route families, authentication, caching, errors, and authorization                     |
| [Testing strategy](testing.md)                      | Developers and release owners | Test suites, prerequisites, safety rules, and release smoke checks                     |
| [Continuous integration](continuous-integration.md) | Maintainers                   | Workflow triggers, path filtering, permissions, deployment gates, and failure recovery |
| [Deployment](deployment.md)                         | Release owners                | Provisioning, secrets, first deployment, verification, and rollback                    |
| [Operations](operations.md)                         | Operators and owners          | Health, scheduled jobs, retention, monitoring, incidents, and recovery                 |
| [Frontend conventions](ui-conventions.md)           | Frontend developers           | Semantic HTML, component identifiers, accessibility, state, and motion rules           |

Application-specific guides:

- [Web application](../apps/web/README.md)
- [API application](../apps/api/README.md)

Repository policies:

- [Contributing](../CONTRIBUTING.md)
- [Security](../SECURITY.md)

## Documentation standards

Maintained documentation must:

1. Describe the current implementation, not a proposed or completed work plan.
2. Identify the source-of-truth file when configuration or behavior can change.
3. Separate local, test, staging, and production instructions.
4. Never include credentials, tokens, connection strings, private user data, or
   values copied from an uncommitted `.env` file.
5. State verification limits. A local build or dry run is not evidence of a
   successful provider integration or production deployment.
6. Update related commands, links, configuration tables, and smoke checks in the
   same change as the code they describe.

Temporary implementation plans, generated reports, browser screenshots, and
one-off investigation notes do not belong in `docs/`. GitHub issues or pull
requests should retain that short-lived project history.
