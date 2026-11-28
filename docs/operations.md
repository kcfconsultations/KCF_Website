# Operations

This guide covers the steady-state operation of the KCF web and API Workers.
Use [deployment](deployment.md) for provisioning and release steps.

## Service inventory

| Service             | Primary check                                | Dependency                                 |
| ------------------- | -------------------------------------------- | ------------------------------------------ |
| `kcf-website`       | `GET https://kcfkiit.in/`                    | Cloudflare static assets and API content   |
| `kcf-api` liveness  | `GET https://api.kcfkiit.in/health/live`     | Worker runtime                             |
| `kcf-api` readiness | `GET https://api.kcfkiit.in/health/ready`    | Worker runtime, Hyperdrive, and PostgreSQL |
| Scheduled jobs      | Admin → Background jobs and Worker cron logs | API Worker, PostgreSQL, and providers      |

Liveness confirms that the process can answer. Readiness performs `SELECT 1`.
Release verification additionally requires `/health/release` and the web release
marker to match the workflow's exact Git commit; an HTTP 200 from an older
deployment is not sufficient.

## Routine checks

After each release:

1. check API liveness and readiness;
2. load the public homepage and a direct public route;
3. load `/admin/login` and `/admin/dashboard` directly, confirm that the
   protected route redirects once to login when signed out, and confirm a
   successful OAuth return restores the requested registered admin route;
4. inspect Cloudflare Worker errors and latency;
5. inspect failed or repeatedly retrying jobs;
6. confirm the latest content publication appears through the public API; and
7. confirm provider operations affected by the release.

Do not use the absence of browser errors as proof that email, media cleanup, or
scheduled recovery succeeded.

## Scheduled work

`apps/api/wrangler.jsonc` defines:

| Schedule     | Operation                                                                         |
| ------------ | --------------------------------------------------------------------------------- |
| Every minute | Claim up to 25 pending jobs and recover processing leases older than five minutes |
| Hourly       | Apply retention, clear expired rate limits, and queue abandoned media cleanup     |

Successful non-read requests also use `waitUntil()` to attempt up to five jobs.
This reduces latency but is not durable. PostgreSQL outbox rows and the every-
minute schedule provide recovery.

Jobs stop retrying after eight attempts or immediately after a permanent mail
classification. Transient retry delay grows exponentially, is capped at one
hour, and honors a larger provider `Retry-After` value.

Owners can inspect and retry eligible failures in Admin → Background jobs.
Before retrying, correct configuration or provider availability; repeated manual
retries do not fix the root cause.

## Job types

| Type                 | Effect                                           | Verification                                              |
| -------------------- | ------------------------------------------------ | --------------------------------------------------------- |
| `deploy`             | Calls the configured frontend deployment hook    | Hook response, subsequent deployment, and public metadata |
| `media-delete`       | Deletes an abandoned or removed Cloudinary asset | Job completion and provider asset state                   |
| `inquiry-email`      | Sends administrator or visitor inquiry mail      | Job provider ID and Gmail Sent                            |
| `admin-invite-email` | Sends an active invitation                       | Job provider ID, Gmail Sent, and invitation state         |
| `task-assigned-email` | Notifies an active assignee of a new task       | Job provider ID, Gmail Sent, and current assignment state |
| `task-reviewed-email` | Notifies an assignee of approval or revision   | Job provider ID, Gmail Sent, and current review state     |

Invitation jobs re-check the invitation immediately before delivery. Revoked,
expired, accepted, or superseded invitations are skipped. An already in-flight
email cannot be recalled, but a revoked invitation cannot grant access.
Task mail also checks the current assignee and task state before delivery.

Gmail has no application idempotency key. A crash after Gmail accepts a message
but before job completion can produce a duplicate on retry. Stable message IDs
and recorded provider IDs reduce ambiguity but do not eliminate that provider
boundary.

## Retention

The hourly cleanup currently enforces:

- inquiries older than 12 months are deleted;
- outbox jobs tied to those inquiries are deleted first;
- completed outbox jobs older than 30 days are deleted;
- expired rate-limit records are deleted; and
- pending media older than one day is marked deleted and queued for provider
  cleanup.

These policies cover application tables only. Review Neon backups, Cloudflare
logs, Gmail Sent, Cloudinary history, and provider access logs separately.

## Monitoring signals

Monitor at minimum:

- non-2xx API rate and latency;
- readiness failures;
- Worker exceptions;
- database connection and query failures;
- count and age of pending, processing, and failed outbox jobs;
- stale processing leases;
- content deployment-hook failures;
- Gmail authentication and quota failures;
- Cloudinary verification or deletion failures; and
- frontend 404 and static-build failures.

The repository does not define paging thresholds. Establish thresholds from real
traffic and provider limits rather than inventing them in application code.

## Incident playbooks

### API readiness fails

1. Check Cloudflare Worker errors.
2. Confirm the Hyperdrive binding exists on the deployed Worker.
3. Confirm Hyperdrive targets the intended Neon host and role, and has query
   caching disabled (`caching.disabled = true`) so admin mutations, optimistic
   locking, and session checks never read stale cached rows.
4. Check Neon availability and connection limits.
5. Compare the deployed Worker version with the last known-good version.
6. Roll back application code only if the database schema is compatible.

Public fallback content may continue rendering, but event actions, inquiries,
simulator evaluation, authentication, and administration should be considered
degraded.

### Jobs are accumulating

1. Confirm the cron triggers are attached to `kcf-api`.
2. Check for processing leases older than five minutes.
3. Inspect the first failed job's safe error and provider status.
4. Validate the relevant Worker secret or deployment hook.
5. Let scheduled recovery process transient failures.
6. Retry terminal jobs only after correcting the cause.

Do not delete pending jobs to make a dashboard look healthy.

### Gmail delivery fails

1. Verify sender email, refresh token, OAuth client, and `gmail.send` scope.
2. Check whether the error is permanent authorization failure, quota/rate
   limiting, or a transient provider failure.
3. Confirm the inquiry or invitation persisted before changing job state.
4. Reauthorize or rotate only the sender credentials, then retry a controlled
   job.
5. Confirm the message in Gmail Sent and at the recipient.

### Media upload or cleanup fails

1. Check Cloudinary credentials and account state.
2. Confirm the file type and 10 MB limit.
3. Inspect completion verification rather than trusting the browser upload.
4. Check retained content references before deletion.
5. Retry provider cleanup after resolving the provider error.

### Public content is stale

1. Query `/api/v1/public/site` and check its ETag.
2. Confirm the browser can reach `VITE_API_BASE_URL`.
3. Inspect the latest `deploy` outbox job.
4. Check the deployment hook and latest web Worker release.
5. Distinguish runtime content staleness from static SEO metadata staleness.

### Deployment fails

1. Identify whether failure occurred during verification, migration, API deploy,
   API smoke test, web build, web deploy, or web smoke test.
2. Do not rerun a migration blindly; inspect migration state first.
3. A GitHub Actions `startup_failure` has no executable jobs and cannot be
   retried. Fix repository Actions policy, then start a new workflow run or push.
4. Rerun ordinary failed jobs only when their prerequisites are unchanged.
5. Keep the previous Worker version available until both smoke tests pass.

## Backup and recovery

Neon backup/restore policy is an infrastructure responsibility. Test restoration
periodically into an isolated branch or database.

Recovery verification must include:

- migration journal and schema;
- authentication tables and invitations;
- published content and revision history;
- media references;
- inquiries and audit history; and
- outbox status, leases, and provider side effects.

Never test restoration by overwriting production.

## Secret rotation

Rotate credentials after suspected exposure, staff/access changes, or provider
policy requirements. Update the authoritative secret store, deploy if required,
and run the relevant smoke test.

Changing `BETTER_AUTH_SECRET` can invalidate sessions. Changing database,
Cloudinary, Gmail, Turnstile, or Cloudflare credentials affects different
boundaries; rotate one boundary at a time when possible and record the result.
