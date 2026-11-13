# Requirements, implementation, and gaps

Reviewed 2026-11-13 against working source based on commit b887bf8, including
pre-existing uncommitted member-creation changes. This is a repository analysis,
not a production acceptance report. Paths below are relative to the repository.

## Product purpose

KCF KIIT (Katalyst Consulting Forum) needs a public consulting/club presence,
controlled publishing by invited staff, and internal task/contribution tracking.
The repository name is KCF Consulting. The documents describe operational and
technical requirements; they do not supply a separate prioritized product roadmap.

## Durable requirements and evidence

| Requirement | Current implementation and source |
| --- | --- |
| Public content must survive API outages safely | Public ContentProvider retains the last validated snapshot and marks it non-live on failure; event anchors require live content. Connect and simulator actions require the API. See public-website/content/ContentProvider.jsx, content/static-content.js, pages/connect/ConnectPage.jsx, and pages/cases/CaseSimulator.jsx under apps/web/src/features. |
| Keep draft changes private until publication | content.service.ts creates versioned revisions, checks expectedVersion, validates publication media, and writes publication/audit/deploy job in a transaction. Source: apps/api/src/modules/content/. |
| Preserve history through ordinary editing | Publishing and rollback create new revisions; published status is archived on replacement. Owner permanent deletion is an explicit exception to history retention (see gaps). |
| Invitation-only Google access | auth.service.ts requires verified Google identity and a live invitation for account creation; every request rechecks user/disabled state. No password or production bypass. Sources: apps/api/src/modules/auth/, modules/administrators/, packages/contracts/src/roles.contracts.ts. |
| Role boundaries | Members use tasks; editors/owners use CMS and task assignment; editors review/manage their own tasks, owners can review/manage all. Reports, manual point changes, access, audit and job retry require owner. site-settings writes require owner; ticker/radar settings are not uniformly owner-only. Sources: authorization.ts and feature services. |
| CMS profile is distinct from a login account | A member content entry is a public profile, not a Better Auth user. In current uncommitted MemberCreateDialog.jsx, profile save and optional owner invitation are separate HTTP operations. Invitation failure retains the saved draft and supports invitation-only retry; publication is separate. |
| Member governance | UI types: leadership, senior-executive, executive, alumni, fic. Current draft contract also accepts an empty type. FIC creation uses an advisory lock and active-FIC check. Leadership ranks president/VP first; display order then name breaks ties within rank. Sources: content.service.ts, content.repository.ts, content.contracts.ts, ContentCollection.jsx, MembersPage.jsx. Do not infer backend FIC immutability merely from a disabled UI control. |
| Optional profile invitation | Current member-invitation.js maps leadership to editor and executives/senior executives to member; requires a KIIT email. Alumni/FIC are ineligible through this shortcut. The owner-only invitation API enforces access separately. These files were uncommitted at review. |
| Trusted media | Signed direct Cloudinary upload, independent completion verification, JPEG/PNG/WebP/AVIF up to 10 MiB, required accessible alt text on publication, reference check across retained revisions before deletion. Sources: modules/media/, content.service.ts, packages/contracts/src/media.contracts.ts. |
| Never lose an accepted inquiry to email failure | Consent/schema, audience, honeypot, Turnstile and rate-limit checks precede transactional inquiry plus two email-job writes. requestId deduplicates. Raw IP is replaced by a peppered hash. Sources: modules/inquiries/, shared/security.ts, inquiries.contracts.ts. |
| Task completion and points must be atomic | An on-time first submission on an instant task completes and awards max points. Late instant submissions, evaluatory tasks and requested revisions go to pending_evaluation. Approval awards 0..maxPoints, completes and writes a ledger row; request_revision yields revision_requested. Sources: modules/tasks/tasks.service.ts, tasks.contracts.ts. |
| IST attribution must be stable across review delays | Task points use the first-submitted timestamp's Asia/Kolkata YYYY-MM, not evaluation time. Manual adjustments use the explicitly selected month. Ledger uniqueness prevents a second award for the same assignment. Sources: tasks.service.ts, db/schema.ts, tasks.contracts.ts. |
| Privacy of internal task information | Owner-only reports/drilldowns/adjustments; another editor's managed-task details suppress individual awarded points. Sources: tasks.service.ts, tasks.reports.service.ts, tasks.repository.ts. |
| Recover asynchronous side effects | outbox_jobs leases/retry state are durable; cron recovers work, while waitUntil is a latency optimization. Six handlers: deploy, media-delete, inquiry-email, admin-invite-email, task-assigned-email, task-reviewed-email. Sources: worker.ts and modules/jobs/. |
| UI consistency and accessibility | Public/member features have separate ownership. Member shared primitives use --member-* tokens in both themes; use semantic controls, explicit labels, native dialogs, stable identifiers, reduced motion and focus behavior. Sources: docs/ui-conventions.md, docs/color-palette-architecture.md, member-website/components/, styles/palette.css. |

## Confirmed discrepancies to reconcile

These are open documentation/implementation questions, not additional features
authorized by a memory refresh. Recheck the files before acting.

| Area | Observed discrepancy | Consequence / next work |
| --- | --- | --- |
| Public provider isolation | docs/architecture.md says both member workspaces avoid ContentProvider. apps/web/src/app/AppProviders.jsx checks only isAdminPath, so /tasks is wrapped in the polling provider. | Decide and implement the documented isolation with a behavioral regression check when working on provider routing. Memory must not claim tasks are already isolated. |
| Archive/delete semantics | docs/architecture.md and docs/testing.md say archive retains publication and deletion preserves history. changeContentLifecycle in content.service.ts archives the live revision on archive/first delete; a second owner delete calls deleteEntryPermanently. db/schema.ts cascades revisions. tests/backend-content.test.ts already expresses the newer behavior. | Align maintained lifecycle descriptions and release smoke checks with the agreed behavior. Restore/unarchive does not republish automatically. |
| Task terminology | docs/architecture.md describes submitted, changes_requested and request_changes. Contracts/service use pending_evaluation, revision_requested and request_revision. | Use exact contract values in clients and tests; update the architecture prose when reconciling docs. |
| Members SEO | PublicRoutes.jsx renders MembersPage, but RouteSeo.jsx and generate-static-routes.mjs still use MEMBERS_COMING_SOON_META (noindex) and exclude /members from sitemap. | Confirm whether directory discoverability is now intended before changing metadata/indexing. Current UI visibility is not proof of crawler visibility. |
| Documentation coverage | docs/api.md omits settings routes, deleted-content restore, bulk invites and /health/release. docs/operations.md lists four job types while jobs.handlers.ts also handles task assignment/review mail. API README's module tree omits settings; web README still lists a standalone media screen. | Reconcile these sections during related feature/documentation work. The navigation has no media route, but media source files and API endpoints remain. |
| Existing memory overclaims | Earlier maps named useTasksWorkspace.js (actual file: useTaskWorkspace.js), called every module a repository owner, and said all needsReview/enabled fields were removed. Current contracts retain needsReview in primitives.common and multiple enable controls; not every module owns persistence. | The new map uses actual ownership and points to contracts rather than repeating these claims. |

## Verification boundaries

The source index covers authored text across the repository, including SQL
migrations and test files. Detailed review traced runtime entrypoints, domain
services, contracts, persistence, major frontend workflows, build/deployment
scripts and the maintained documentation. It is not an exhaustive security audit,
per-pixel UI review, live database inspection, or provider/deployment verification.
Uncommitted changes may evolve independently; check git status and fingerprints.
