# KCF compact project memory

Reviewed 2026-11-14 against the current working tree. This describes source and
documentation, not a deployed release.

- Product: KCF KIIT public site, invitation-only CMS (/admin), internal task and
  contribution-point workspace (/tasks).
- Stack: Node 24 npm workspaces; React 19/Vite web; Hono API on Cloudflare Workers
  plus a local Node adapter; PostgreSQL/Drizzle; @kcf/contracts Zod schemas.
- Ownership: web and API share contracts; routes -> services -> UnitOfWork ->
  repositories. Keep public/member features separate; reuse genuine member
  primitives at member-website root with light/dark --member-* tokens.
- Data: PostgreSQL revisions are authoritative; runtime public polling and
  static SEO rebuilding are separate. Mutations pair business data, audit and
  outbox jobs transactionally where the domain workflow requires it.
- Access: invited Google accounts; member/editor/owner enforced by API. A CMS
  member profile does not itself grant an account or publish a profile.
- Tasks: on-time first instant submission awards points; review handles late and
  evaluatory work. Task awards use first-submission IST month, not review month.
- Operations: two Worker targets; Hyperdrive/Neon; minute outbox/hourly cleanup.
  Release configuration and local checks do not establish live provider success.
- Preserve the user's working changes. Maintain durable source-backed memory
  alongside authorized behavior changes; do not accumulate copied code or logs.

Read only the relevant reference:

- [Memory workflow and freshness check](skills/kcf-memory/SKILL.md)
- [Architecture, modules and file ownership](memory-map.md)
- [Requirements and known gaps](skills/kcf-memory/references/requirements.md)
- [Commands, validation and operations](skills/kcf-memory/references/workflows.md)
- [Maintained documentation](../docs/README.md)

Known gaps to recheck: /tasks still mounts ContentProvider; the members page
renders while its SEO remains noindex/coming soon; Worker ticker caching and
job-retry audit behavior need review. Do not infer live provider success from
local source or checks.
