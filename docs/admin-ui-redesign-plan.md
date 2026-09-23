# Admin workspace redesign

Date: 2026-09-22. Scope: the entire authenticated administration interface and sign-in screen. This is a frontend redesign, not a change to permissions, email delivery, content lifecycle, or database contracts.

## Design direction

A quiet editorial workspace: warm off-white canvas, white surfaces, charcoal typography, fine neutral borders, and KCF burgundy used only for primary actions and selected navigation. No decorative gradients, stock imagery, glass effects, oversized marketing headlines, or invented analytics. Existing Lucide icons provide consistent visual anchors. Use the existing sans-serif font stack, tabular numerals for counts, and compact uppercase section labels sparingly.

Tokens: canvas #f6f7f9; surface #ffffff; text #20252e; muted #626b78; border #e2e5ea; accent #922b3d; accent-soft #f7edf0; success #206149; danger #a52b3c. A 4px spacing scale, 8–12px surface radii, restrained shadows, visible keyboard focus, and 40px minimum controls create consistency. Status is always expressed in text as well as color.

## Information architecture and shell

- Desktop: persistent 220px left rail with KCF monogram, workspace identity, grouped Workspace and Administration navigation, and account information. Main content is width-constrained but uses wide screens effectively.
- Navigation: Overview, Content, Media library, Inquiries; owner-only Team access, Activity log, Background jobs. Keep current URLs and role checks. Highlight the current page with an icon, tint, and text weight.
- Top bar: workspace breadcrumb, public website link, and sign-out. No fake global search, notifications, or theme switches.
- Mobile/tablet: rail becomes a compact top navigation that wraps without hiding destinations or requiring a focus-trap drawer. Nested content navigation becomes a horizontally scrollable strip. Page content remains usable at 390px and keyboard accessible.
- Page header: clear title and a one-sentence purpose. Feedback appears immediately below the header. Empty alerts do not occupy space. Loading has a visible status; errors retain retry. Keep content navigation and browser-exit unsaved-work guards intact.
- Account: display real email, current role, and existing identity; do not introduce usernames or change authentication.

## Page-by-page components

### Sign-in

Centered white sign-in card with restrained brand mark, invitation-only explanation, Google action, Turnstile, checking/disabled states, and readable error feedback. Public website remains reachable. No changes to Google or anti-bot flow.

### Overview

Four concise metric cards from real API counts. A two-column workspace below: drafts needing attention, collection table, and recent publications on the left; shortcuts, published settings, media readiness, and owner-only deliveries on the right. Smaller headings and consistent card borders replace the oversized dark introduction. Empty records receive helpful text, not fabricated content. Refresh shows its actual busy state and timestamp.

### Content

- Nested navigation separates Site settings (event, social, footer, ticker) from Collections (five existing collections), with icons and understated active styling.
- Collection header shows purpose. Active / Archived / Deleted are segmented shared-view controls with counts; Deleted stays owner-only. Add remains an explicit primary action.
- Add a working local title/slug search for collection records, with a clear no-match state. Do not hide unsaved editors unexpectedly when changing filters.
- Record disclosures show title, slug/status metadata, draft/review/unsaved indicators. Opening a record reveals a white editing surface with readable spacing rather than a wall of nested dark outlines.
- Human-readable field labels retain stable accessible identifiers. Short text uses inputs; longer prose uses textareas; URL/email fields remain safe to edit. Nested objects and repeatable lists get lightweight section dividers, numbered items, and distinct reorder/remove controls. Media selection shows the current image preview when available.
- Separate primary Save draft and Publish saved revision from secondary reload/unpublish and a clearly marked lifecycle area. Existing confirmation dialogs and concurrency protections remain. Explain disabled publish when unsaved changes exist.
- Revision history is an immutable timeline-style disclosure: version, event/status, timestamp, writer email, publisher email when relevant, actor and source revision. Raw stored data stays available as secondary technical detail. Load/restore actions preserve current permissions and behavior; never add revision delete.
- Shared archive is organization-wide and does not unpublish; deleted records retain read-only history. Make these distinctions visible without large warning walls.

### Media library

An upload disclosure/card with format/alt-text guidance; responsive asset cards with consistent previews, filename/status, editable alt text/caption, and metadata save. References display readable structured entries rather than a page-level JSON toast. Owner deletion requires confirmation and still respects server reference protection. Search filters the loaded library with an explicit empty state. Pending/deleting states remain visible.

### Inquiries

An inbox toolbar with Export CSV, search of the current loaded page, and status filter. Message cards clearly separate sender, email, audience/organization, timestamp, body, and status control. New items receive a subtle accent. Long text and email addresses wrap. Owner delete is confirmed; editors keep existing allowed status actions. Existing 100-row pagination stays, with page context and truthful limited-page search labeling.

### Team access

Invitation card explains editor versus owner privileges, collects Google email and role, and queues the existing invitation email. Invitations and accounts have distinct sections, readable status chips, expiration metadata, and role/access controls. Revoke and access changes retain API enforcement; own-account changes remain disabled with explanatory text. No UI claims invitation delivery is complete when only queued.

### Activity log

Chronological compact event rows: readable action, timestamp, actor, expandable original event details. Search is explicitly limited to the loaded page. Preserve immutable records and existing pagination. Empty state explains activity appears as work happens.

### Background jobs

Compact operational cards with readable job type, textual status, attempt count, safe server-provided failure details, and Retry only on failed jobs. Status filters work on loaded results. Explain that publication and deployment completion differ. Do not add manual send controls or fabricate worker health.

## Interaction and accessibility contract

- Real semantic headings, nav landmarks, labels, buttons, disclosures, status regions, and aria-current/pressed states.
- Keyboard focus has high-contrast outline; no hover-only operations. Native dialogs are used for destructive confirmations, including cancellation paths.
- Busy controls prevent duplicate mutations. Stable forms must not lose entered data on unrelated refresh. Existing backend errors remain visible.
- Scope every new style to `.kcf-admin`; public pages must remain unchanged. Honor prefers-reduced-motion and avoid animation-dependent behavior.
- Long strings, nested JSON, wide tables, and images cannot force viewport overflow. Local table/code scroll is acceptable; full-page horizontal scroll is not.
- Keep OAuth secrets and email configuration untouched; do not send real emails for visual testing.

## Implementation sequence / resumable checklist

- [x] Inspect all existing admin pages, permissions, content workflows, and browser tests.
- [x] Write this durable plan before implementation.
- [x] Build shared shell, page metadata, sign-in treatment, and design tokens.
- [x] Restyle overview and content workspace, refine field controls and revision presentation.
- [x] Implement consistent media, inbox, team access, activity, and jobs components with functional filters and empty states.
- [x] Run lint/type checks, existing unit/integration and browser regression tests; add cross-page responsive coverage.
- [x] Inspect desktop/mobile screenshots, correct layout problems, run production build/static checks.
- [x] Update repository memory and this checklist; summarize outcome and any remaining limits.

## Acceptance

All seven admin pages and sign-in share one coherent visual system. Existing owner/editor permissions, drafts, publishing, archive/restore/delete, attribution, unsaved-work guards, uploads, invitations, inquiries, retries, and pagination continue working. Revision history remains immutable. Every displayed control has a real behavior. Desktop and 390px layouts are inspected. All applicable automated checks pass; any unavailable verification is explicitly recorded.

## Completion record

Implemented under `apps/web/src/features/admin`: `AdminApp` is the small composition root; `routes` selects the active page; `layout` owns the persistent shell; shared admin controls live in `components`; and every screen owns its private UI and logic in `pages/<feature>`. The content feature therefore keeps its editor fields, revision workflow, hooks, and request actions in `pages/content`, while media keeps its cards, upload form, and request actions in `pages/media`. The former `AdminPanels` file is split into Media, Inquiries, Administrators, Activity, and Jobs pages. Permission booleans consistently use `isOwner`, while navigation rules use `ownerOnly`. Primary navigation uses real links; keyboard skip-to-workspace support and all existing content-leave guards are retained. Short/long field controls are chosen by field purpose, not by changing length while typing, so the focused control remains stable.

Verification: lint and typecheck clean; 61 unit/integration tests, eight browser workflows, and three static-build checks pass; production web/API build succeeds. Desktop and mobile screenshots are saved under `output/playwright/admin-*.png`. Visual review corrected media-preview overflow and the offscreen skip-link treatment; job filter choices stay stable after retrying the last failed job. Existing bundle-size warnings remain, including the Three.js chunk; performance code-splitting is outside this redesign.

No schema migrations, backend changes, environment/credential edits, production data changes, or deployment were needed for this redesign. Invitations and retries in browser tests use an isolated temporary database without a running delivery worker. Real Google login, Cloudinary upload, and Gmail delivery remain the existing provider smoke checks; they were not re-exercised as live external operations for a visual redesign. Automated checks and screenshot review are not a full accessibility certification.
