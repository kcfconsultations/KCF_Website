# Security policy

## Supported code

Security fixes are applied to the actively maintained default branch and the
currently deployed release. Historical branches and unmaintained deployments
are not supported unless a maintainer explicitly designates them.

## Reporting a vulnerability

Do not open a public issue containing vulnerability details, credentials,
personal data, exploit code, or production logs.

Use GitHub private vulnerability reporting when it is enabled for the
repository. Otherwise, contact the repository owner through a private,
previously established channel and include:

- the affected component and revision;
- impact and prerequisites;
- minimal reproduction steps;
- whether production data or credentials may be exposed; and
- any temporary mitigation already applied.

Share the minimum sensitive evidence required. Redact tokens, cookies, database
URLs, OAuth codes, inquiry contents, and personal information.

Maintainers should acknowledge the report privately, reproduce it in an isolated
environment, assess affected deployments, rotate exposed credentials, and
coordinate a fix and disclosure appropriate to the impact.

## Secret handling

Secrets belong in:

- local `.env` files excluded by Git;
- Cloudflare Worker secrets;
- GitHub environment secrets; or
- provider-managed secret stores.

Secrets must never appear in source files, browser variables, screenshots,
workflow artifacts, issues, pull requests, or application logs.

Values prefixed with `VITE_` are public. Do not put credentials in them.

If a secret is exposed:

1. revoke or rotate it at the provider;
2. update the authoritative secret store;
3. review logs and recent use;
4. invalidate dependent sessions or tokens when applicable;
5. deploy the corrected configuration; and
6. perform the relevant smoke test.

Removing a secret from Git history does not revoke it.

## Security boundaries

The implementation relies on these controls:

- invitation-only Google authentication through Better Auth;
- database-backed session and account checks;
- server-side owner/editor authorization;
- exact origin validation and credentialed CORS;
- secure headers, body limits, validation, and safe error responses;
- Turnstile and database-backed rate limiting;
- signed media uploads followed by server-side provider verification;
- public-payload filtering for private content;
- peppered IP hashes instead of raw visitor IP storage; and
- durable transactional outbox processing.

Changes to these boundaries require negative tests and, where relevant,
credentialed staging or production smoke tests.

## Dependency and infrastructure security

Review `npm audit` findings rather than applying unreviewed forced upgrades.
Pin and review GitHub Actions according to repository policy. Use least-privilege
Cloudflare, Neon, Google, Gmail, and Cloudinary credentials.

Database restoration must be tested in an isolated Neon branch or database.
Never overwrite production as the first recovery action.
