# Requirements, implementation, and gaps

Reviewed 2026-11-14 against the current working tree after the sprint. This is
a source and documentation analysis, not a production acceptance report. Paths
below are relative to the repository.

## Product purpose

KCF KIIT (Katalyst Consulting Forum) needs a public consulting/club presence,
controlled publishing by invited staff, and internal task/contribution tracking.
The repository name is KCF Consulting. The documents describe operational and
technical requirements; they do not supply a separate prioritized product roadmap.

## Durable requirements and evidence

| Requirement | Current implementation and source |
| --- | --- |
| Public content must survive API outages safely | Public ContentProvider retains the last validated snapshot and marks it non-live on failure; event anchors require live content. Connect inquiries require the API. See public-website/content/ContentProvider.jsx, content/static-content.js, and pages/connect/ConnectPage.jsx under apps/web/src/features. |
| Keep draft changes private until publication | services/content.drafts.service.ts creates versioned revisions and checks expectedVersion; services/content.lifecycle.service.ts validates publication media and writes publication/audit/deploy job in a transaction. Source: apps/api/src/modules/content/. |
| Preserve history through ordinary editing | Publishing and rollback create new revisions; published status is archived on replacement. The first owner delete retains history; a second owner delete permanently removes the entry and revisions. |
| Invitation-only Google access | auth.service.ts requires verified Google identity and a live invitation for account creation; every request rechecks user/disabled state. Workspace roles (`owner`, `editor`, `member`) are strictly restricted to `@kiit.ac.in` accounts at invite, sign-in, session-create, and request-resolution boundaries. The singleton `"office"` role (enforced via PostgreSQL partial unique indexes in `0008_office_singleton_role.sql`) is the sole non-`@kiit.ac.in` exception, has full Owner-equivalent permissions, is excluded from task assignments, and is immutable via the API (bootstrapped/promoted via `apps/api/scripts/bootstrap-office.ts` only). Sources: apps/api/src/modules/auth/, modules/administrators/, packages/contracts/src/roles.contracts.ts. |
| Role boundaries | Members use tasks; editors/owners use CMS and task assignment; editors review/manage their own tasks, owners can review/manage all. Reports, manual point changes, access, audit and job retry require owner. site-settings writes require owner; ticker/radar settings are not uniformly owner-only. Sources: authorization.ts and feature services. |
| CMS profile is distinct from a login account | A member content entry is a public profile, not a Better Auth user. In admin/pages/content/forms/member/MemberCreateDialog.jsx, profile save and optional owner invitation are separate HTTP operations. Invitation failure retains the saved draft and supports invitation-only retry; publication is separate. |
| Member governance | UI types: leadership, senior-executive, executive, alumni, fic. Current draft contract also accepts an empty type. FIC creation uses an advisory lock and active-FIC check. Leadership ranks president/VP first; display order then name breaks ties within rank. Sources: content/services/content.drafts.service.ts, content/repositories/content.repository.ts, content.contracts.ts, admin/pages/content/collection/MemberCollection.jsx, MembersPage.jsx. Do not infer backend FIC immutability merely from a disabled UI control. |
| Optional profile invitation | admin/pages/content/forms/member/member-invitation.js maps leadership to editor and executives/senior executives to member; requires a KIIT email. Alumni/FIC are ineligible through this shortcut. The owner-only invitation API enforces access separately. |
| Trusted media | Signed direct Cloudinary upload, independent completion verification, JPEG/PNG/WebP/AVIF up to 10 MiB, required accessible alt text on publication, reference check across retained revisions before deletion. Sources: modules/media/, content/services/content.lifecycle.service.ts, packages/contracts/src/media.contracts.ts. |
| Never lose an accepted inquiry to email failure | Consent/schema, audience, honeypot, Turnstile and rate-limit checks precede transactional inquiry plus two email-job writes. requestId deduplicates. Raw IP is replaced by a peppered hash. Sources: modules/inquiries/, shared/security.ts, inquiries.contracts.ts. |
| Task completion and points must be atomic | An on-time first submission on an instant task completes and awards max points. Late instant submissions, evaluatory tasks and requested revisions go to pending_evaluation. Approval awards 0..maxPoints, completes and writes a ledger row; request_revision yields revision_requested. Sources: modules/tasks/services/tasks.assignments.service.ts, tasks.contracts.ts. |
| IST attribution must be stable across review delays | Task points use the first-submitted timestamp's Asia/Kolkata YYYY-MM, not evaluation time. Manual adjustments use the explicitly selected month. Ledger uniqueness prevents a second award for the same assignment. Sources: tasks/services/tasks.assignments.service.ts, tasks/services/tasks.points.service.ts, db/schema.ts, tasks.contracts.ts. |
| Privacy of internal task information | Owner-only reports/drilldowns/adjustments; another editor's managed-task details suppress individual awarded points. Sources: tasks/services/tasks.read.service.ts, tasks/services/tasks.reports.service.ts, tasks/repositories/tasks.read.repository.ts. |
| Recover asynchronous side effects | outbox_jobs leases/retry state are durable; cron recovers work, while waitUntil is a latency optimization. Six handlers: deploy, media-delete, inquiry-email, admin-invite-email, task-assigned-email, task-reviewed-email. Sources: worker.ts and modules/jobs/. |
| UI consistency and accessibility | Public/member features have separate ownership. Member shared primitives use --member-* tokens in both themes; action feedback uses shared toasts while initial data failures remain visible in-page. Use semantic controls, explicit labels, native dialogs, stable identifiers, reduced motion and focus behavior. Sources: docs/ui-conventions.md, docs/color-palette-architecture.md, member-website/components/, styles/palette.css. |

## Open implementation questions

These observations need product or engineering decisions before behavior changes.
Recheck the source before acting.

| Area | Observed discrepancy | Consequence / next work |
| --- | --- | --- |
| Task provider isolation | apps/web/src/app/AppProviders.jsx excludes only /admin, so /tasks still mounts the public ContentProvider and can poll public content. | Decide whether tasks should be isolated before changing routing; architecture docs now describe actual behavior. |
| Worker ticker cache | ticker.service.ts stores quotes in a closure created by ticker.routes.ts; worker.ts creates the Hono app for each request. | The in-process 60-second cache appears ineffective in the Worker runtime. Verify with a Worker-level test before choosing cache ownership. |
| Job retry audit | jobs.service.ts retries a failed job then records audit outside a transaction; jobs.repository.ts does not report whether the retry matched a row. | A failed audit can leave an unaudited retry, and an ineligible retry can still return 204. Fix with a transaction and affected-row check when changing jobs. |
| **Pending Live DB Rollout TODO (Singleton `office` Role)** | Migration `0008_office_singleton_role.sql` and the CLI script `npm run admin:bootstrap-office <kcf-office-email>` have NOT been applied to the live/production database yet (tested locally only). | When this commit is pushed to production: (1) run `0008_office_singleton_role.sql` on the live DB, and (2) run `npm run admin:bootstrap-office <official-kcf-office-email>` (or promote the official KCF office row in `"user"` to `role = 'office'`) so the KCF office mail is registered as the immutable singleton exception. |

## Verification boundaries

The source index covers authored text across the repository, including SQL
migrations and test files. Detailed review traced runtime entrypoints, domain
services, contracts, persistence, major frontend workflows, build/deployment
scripts and the maintained documentation. It is not an exhaustive security audit,
per-pixel UI review, live database inspection, or provider/deployment verification.
Uncommitted changes may evolve independently; check git status and fingerprints.
