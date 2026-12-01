# Outbound Email Reference

This document describes the current outbound email system in KCF Consulting:
transport format, sender/receiver rules, delivery lifecycle, message templates,
and every interpolated variable.

**Sources of truth:**

- Email templates (plain text & invitation HTML):
  `apps/api/src/modules/jobs/mail-templates.ts`
- Job delivery rules: `apps/api/src/modules/jobs/jobs.handlers.ts`
- Database lookups for mail payloads:
  `apps/api/src/modules/jobs/jobs.repository.ts`
- Gmail MIME encoding (`text/plain` and `multipart/alternative`) and transport:
  `apps/api/src/integrations/gmail.ts`
- Retry policy and outbox claiming: `apps/api/src/modules/jobs/jobs.service.ts`
- Environment configuration: `apps/api/src/config/env.ts`

## Transport & Shared Format

All outbound emails are queued atomically in PostgreSQL (`outbox_jobs`) within
the same transaction as the triggering business action and delivered
asynchronously via the Gmail REST API
(`POST https://gmail.googleapis.com/gmail/v1/users/me/messages/send`).

| Property | Current behavior |
| --- | --- |
| **Sender (`From`)** | `KCF Consulting <GMAIL_SENDER_EMAIL>` |
| **Format (`Content-Type`)** | **Plain text** (`text/plain; charset=UTF-8`, base64) for Emails 1, 2, 5, 6, and 7. **HTML + plain-text fallback** (`multipart/alternative; boundary="kcf-alt-<jobId>"`, `text/plain` part first, `text/html` part second, both UTF-8 base64) for **Emails 3 and 4 only** (workspace invitations). |
| **Subject encoding** | UTF-8 Base64 encoded words (`=?UTF-8?B?...?=`), folded every 10 Unicode characters. Max 240 characters; CR/LF stripped or rejected. |
| **Message-ID** | `<kcf-${job.id}@${senderDomain}>` (uses the outbox job UUID and the domain of `GMAIL_SENDER_EMAIL`). |
| **Date header** | `new Date(job.created_at).toUTCString()` |
| **Recipients (`To`)** | 1 to 10 valid email addresses per message. |
| **Retries** | Up to 8 attempts (`jobs.service.ts`); non-retryable errors (`retryable === false`) fail immediately without retrying. |
| **Demo guard** | Outbox jobs with `payload.demo` truthy are rejected before calling Gmail. |

### Required Environment Variables

| Variable | Purpose |
| --- | --- |
| `GMAIL_CLIENT_ID` | Google OAuth client ID for the Gmail sender |
| `GMAIL_CLIENT_SECRET` | Google OAuth client secret for the Gmail sender |
| `GMAIL_REFRESH_TOKEN` | OAuth refresh token for the Gmail sender account |
| `GMAIL_SENDER_EMAIL` | Email address used in `From: KCF Consulting <...>` and `Message-ID` |
| `ADMIN_APP_URL` | Base URL for `/admin` links (default `http://localhost:5173/admin`); its origin is also used to derive `${origin}/tasks` |
| `INQUIRY_NOTIFICATION_EMAIL` | Optional override recipient for admin inquiry alerts; falls back to published `connect-page.notificationRecipients` when empty |

---

## Email Catalog

There are **4 outbox job types** that produce **7 distinct email variants**:

| # | Outbox job type | Variant / condition | Format | Receiver (`To`) | `Reply-To` | Purpose |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `inquiry-email` | `target: "admin"` | Plain text | `[INQUIRY_NOTIFICATION_EMAIL]` or `connect-page.notificationRecipients` | Requester's email (`inquiry.email`) | Alert KCF coordinators of a new `/connect` inquiry |
| 2 | `inquiry-email` | `target: "visitor"` | Plain text (static) | `[inquiry.email]` | *(none)* | Confirm receipt of a `/connect` inquiry to the visitor |
| 3 | `admin-invite-email` | `invite.role === "member"` | **HTML + plain-text fallback** | `[invite.email]` | *(none)* | Invite a member to the KCF Task Workspace (`/tasks`) |
| 4 | `admin-invite-email` | `invite.role` is `"editor"` or `"owner"` | **HTML + plain-text fallback** | `[invite.email]` | *(none)* | Invite an editor or owner to KCF Administration (`/admin`) and Task Workspace (`/tasks`) |
| 5 | `task-assigned-email` | Task assigned with `notifyByEmail: true` | Plain text | `[row.email]` (assignee) | *(none)* | Notify a member of a new task assignment and deadline |
| 6 | `task-reviewed-email` | `assignment.status === "completed"` | Plain text | `[row.email]` (assignee) | *(none)* | Notify a member that their task submission was evaluated and points were awarded |
| 7 | `task-reviewed-email` | `assignment.status === "revision_requested"` | Plain text | `[row.email]` (assignee) | *(none)* | Notify a member that a revision was requested on their submission |

---

## Detailed Formats & Variables

### 1. Inquiry — Admin Notification

- **Job type**: `inquiry-email` (`payload: { inquiryId, target: "admin" }`)
- **Format**: Plain text
- **Trigger**: Visitor submits `POST /api/v1/public/inquiries`
- **Sender**: `KCF Consulting <GMAIL_SENDER_EMAIL>`
- **Receiver**: `[INQUIRY_NOTIFICATION_EMAIL]` if set, otherwise `connect-page.notificationRecipients` from published `connect-page` content
- **Reply-To**: `inquiry.email`
- **Skip / error conditions**: Skipped silently if the inquiry row no longer exists; fails with a retryable error if `INQUIRY_NOTIFICATION_EMAIL` is unset and no published `connect-page` singleton exists

**Subject:** `New KCF connection request`

**Variables:** `inquiry.name`, `inquiry.email` (also `Reply-To`), `inquiry.organization` (defaults to `"Not provided"`), `inquiry.audience`, `inquiry.created_at` (UTC), `inquiry.message`, `config.ADMIN_APP_URL` (`/inquiries` appended).

---

### 2. Inquiry — Visitor Confirmation

- **Job type**: `inquiry-email` (`payload: { inquiryId, target: "visitor" }`)
- **Format**: Plain text (static confirmation email)
- **Trigger**: Visitor submits `POST /api/v1/public/inquiries`
- **Sender**: `KCF Consulting <GMAIL_SENDER_EMAIL>`
- **Receiver**: `[inquiry.email]`
- **Note**: Uses the static template in `mail-templates.ts` (`buildInquiryVisitorEmail`), independent of the CMS `connect-page.confirmation` field (which continues to serve the in-browser HTTP confirmation banner returned by `inquiries.service.ts`).

**Subject:** `KCF has received your message`

---

### 3. Workspace Invitation — Member

- **Job type**: `admin-invite-email` (`payload: { inviteId }`)
- **Format**: `multipart/alternative` — branded HTML email (table layout, KCF header/logo, primary CTA button, direct URL, highlighted sign-in account & expiry box) with matching plain-text fallback
- **Trigger**: Owner creates a single or bulk invitation with `role: "member"` (or creates a member with invitation in CMS)
- **Sender**: `KCF Consulting <GMAIL_SENDER_EMAIL>`
- **Receiver**: `[invite.email]`
- **Skip conditions**: Skipped silently if the invitation is accepted, revoked/deleted, or expired (`findActiveInviteById`)

**Subject:** `You are invited to the KCF Task Workspace`

**Variables:** `taskWorkspaceUrl` (`${origin}/tasks`), `invite.email`, `invite.expires_at` (UTC). All dynamic fields are HTML-escaped before insertion into the HTML part.

---

### 4. Workspace Invitation — Editor / Owner

- **Job type**: `admin-invite-email` (`payload: { inviteId }`)
- **Format**: `multipart/alternative` — branded HTML email (primary Admin Panel CTA button + secondary Task Workspace button, direct URLs, highlighted sign-in account & expiry box) with matching plain-text fallback
- **Trigger**: Owner creates an invitation with `role: "editor"` or `role: "owner"`
- **Sender**: `KCF Consulting <GMAIL_SENDER_EMAIL>`
- **Receiver**: `[invite.email]`
- **Skip conditions**: Skipped silently if the invitation is accepted, revoked/deleted, or expired

**Subject:** `You are invited to KCF administration`

**Variables:** `invite.role` (capitalized as `Editor` or `Owner`), `config.ADMIN_APP_URL`, `taskWorkspaceUrl` (`${origin}/tasks`), `invite.email`, `invite.expires_at` (UTC). All dynamic fields are HTML-escaped before insertion into the HTML part.

---

### 5. Task Assigned

- **Job type**: `task-assigned-email` (`payload: { assignmentId }`)
- **Format**: Plain text
- **Trigger**: Owner or editor creates a task or adds assignees with `notifyByEmail: true`
- **Sender**: `KCF Consulting <GMAIL_SENDER_EMAIL>`
- **Receiver**: `[row.email]` (assigned user's email)
- **Skip conditions**: Skipped silently if the assignment does not exist, the user is disabled, the task is archived, or the assignment is cancelled

**Subject:** `New KCF task assigned: ${row.title}` (bounded to 240 characters)

**Variables:** `row.name` (falls back to `row.email`), `row.title`, `row.max_points`, `modeLabel` (`"Instant point allocation (when submitted on time)"` vs `"Evaluatory review after submission"`), `row.deadline` (UTC), `${tasksAppUrl()}/my-tasks`.

---

### 6. Task Evaluated / Approved

- **Job type**: `task-reviewed-email` (`payload: { assignmentId }`)
- **Format**: Plain text
- **Trigger**: Owner or task-owning editor approves/evaluates a submitted assignment (`status = "completed"`)
- **Sender**: `KCF Consulting <GMAIL_SENDER_EMAIL>`
- **Receiver**: `[row.email]`
- **Skip conditions**: Skipped silently if the assignment does not exist, the user is disabled, or `row.status` is neither `"completed"` nor `"revision_requested"`

**Subject:** `Task evaluated: ${row.title} (${row.awarded_points}/${row.max_points} pts)` (bounded to 240 characters)

**Variables:** `row.name` (falls back to `row.email`), `row.title`, `row.awarded_points`, `row.max_points`, `row.evaluation_feedback` (optional — both the `FEEDBACK` heading and content are omitted when empty/whitespace), `${tasksAppUrl()}/my-tasks`.

---

### 7. Task Revision Requested

- **Job type**: `task-reviewed-email` (`payload: { assignmentId }`)
- **Format**: Plain text
- **Trigger**: Owner or task-owning editor requests a revision on a submitted assignment (`status = "revision_requested"`)
- **Sender**: `KCF Consulting <GMAIL_SENDER_EMAIL>`
- **Receiver**: `[row.email]`
- **Skip conditions**: Skipped silently if the assignment does not exist, the user is disabled, or `row.status` is neither `"completed"` nor `"revision_requested"`

**Subject:** `Revision requested: ${row.title}` (bounded to 240 characters)

**Variables:** `row.name` (falls back to `row.email`), `row.title`, `row.evaluation_feedback` (required), `${tasksAppUrl()}/my-tasks`.
