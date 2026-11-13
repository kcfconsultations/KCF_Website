---
name: kcf-memory
description: Recall, verify, and maintain KCF Consulting repository knowledge about architecture, CMS and task workflows, documented requirements, operational constraints, and implementation gaps. Use for substantial KCF changes, onboarding, cross-stack planning, or an explicit project-memory refresh.
---

# KCF project memory

This is repository-scoped, version-controlled knowledge. It does not configure
ChatGPT account memory or require a hosted memory service.

## Recall

1. Read [the compact context](../../codex-memory-map.md) and inspect
   `git status --short` before editing.
2. Select the reference that answers the task:
   - [Architecture and file ownership](../../memory-map.md): entrypoints,
     modules, persistence, UI ownership, and data flows.
   - [Requirements and gaps](references/requirements.md): business rules,
     actual versus documented behavior, and areas needing reconciliation.
   - [Development and operations](references/workflows.md): setup, validation,
     configuration ownership, release gates, and recovery.
3. For a refresh or broad planning task, run from the repository root:

   ```sh
   node .agents/skills/kcf-memory/scripts/source-index.mjs --check
   ```

   Exit 0 means the indexed files match; 1 means source drift; 2 means the check
   could not run. A matching fingerprint does not prove the prose is correct or
   that tests pass. For a narrow task, verify its source files directly instead
   of loading the full index.
4. Read the relevant current implementation and contracts. Docs express intended
   operation; code describes implemented behavior; tests provide evidence only
   when run. If they disagree, state the disagreement and its practical effect.
   Do not silently turn a defect into a requirement.

## Maintain

Update the existing canonical reference when an authorized change makes it stale.
Keep the summary short and link to detailed information instead of duplicating it.
Record the source paths, review date, and whether a fact comes from tracked code,
uncommitted work, documentation, a test run, or an unresolved inference. For
behavior changes also update the closest maintained document under `docs/`.

During a memory refresh, inspect changed paths from the check, trace affected
callers/contracts/tests, correct the references, then explicitly refresh:

```sh
node .agents/skills/kcf-memory/scripts/source-index.mjs --refresh
node .agents/skills/kcf-memory/scripts/source-index.mjs --check
```

The refresh records file names and SHA-256 hashes; it does not analyze code or
update prose. Review additions/removals before refreshing. Include the updated
index with the memory change. Do not refresh merely to hide a mismatch.

Keep lasting requirements and decisions here, not completed task logs, guessed
roadmaps, pixel measurements already documented elsewhere, or copied code.
Do not ingest `.env`, credentials, private inquiry/member records, provider
dashboards, generated build output, or dependency trees. Inspect safe configuration
schemas and `.env.example` instead. Respect the user's current scope and existing
authorization; this skill grants no permission to change external systems.

## Inventory limits

[source-index.json](references/source-index.json) inventories tracked and
non-ignored working files in application, contract, test, documentation, workflow,
and selected root configuration paths. It excludes dependencies, generated files,
binary assets, local environment files, and the memory artifacts themselves.
Hashes normalize CRLF to LF so a checkout on another OS does not create false
drift. The index records a working-tree snapshot, not a deployed release or a
claim that every file was individually audited.
