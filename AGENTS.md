# KCF repository guidance

For substantial work in this repository, read
[the project memory skill](.agents/skills/kcf-memory/SKILL.md), then only the
references relevant to the task. For file navigation use
[the architecture map](.agents/memory-map.md). Check current source before
depending on remembered behavior; known documentation disagreements are recorded
in [requirements and gaps](.agents/skills/kcf-memory/references/requirements.md).

Preserve existing working-tree changes. Keep durable project memory current when
an authorized change alters behavior, ownership, requirements, or operations.
Record verified facts with source paths, distinguish intended behavior from actual
behavior, and remove superseded claims. Do not store credentials, personal data,
production snapshots, or transient execution logs in memory.

Follow [CONTRIBUTING.md](CONTRIBUTING.md) and the [documentation index](docs/README.md).
Keep web/API boundaries and shared contracts intact. Routes handle HTTP, services
coordinate domain operations through UnitOfWork, and repositories own database
queries. Keep audit/outbox writes atomic with the business mutation.

Use the smallest relevant checks during development; use the complete documented
verification sequence for release-bound changes. Browser tests and production
builds run sequentially because they share the generated content snapshot.
Memory maintenance does not authorize deployments, migrations, invitations,
provider messages, or production data changes.
