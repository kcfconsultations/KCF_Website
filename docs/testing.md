# Verification

Start local PostgreSQL, install dependencies, migrate and seed as in README. Run:

```sh
npm run lint
npm run typecheck
npm test
npx playwright install chrome
npm run test:e2e
npm run build
npm run test:build
npm audit
```

API tests use actual PostgreSQL in isolated random kcf_test_* databases, not an in-memory substitute. They cover seed/schema validation, RBAC, invitation expiry, draft isolation, concurrent conflicts, publish/rollback/audit, members, simulator secrecy, inquiry persistence/deduplication/abuse, outbox retry/leases, retention, media references, CSV and ticker failures. SSR tests protect the public semantic DOM, event enablement, route navigation, SEO and existing globe geometry.

Browser tests run a separate Vite/API pair on 5175/3011. They use actual Better Auth database sessions with signed cookies. Only the external Turnstile challenge is a fixture; there is no production auth bypass. Tests publish content, disable/enable event links, create a visible member, answer a simulator, submit/manage an inquiry, check mobile overflow, and reject forged/revoked sessions. Google identity exchange and real Cloudinary/Resend delivery require credentials and are deployment smoke checks, not mocked success claims.

## Staging/production smoke checklist

- Health live/ready succeed; unknown API routes return JSON 404.
- An uninvited Google account cannot finish login; invited owner can. Expired invite and disabled user fail.
- Editor cannot invite, change global settings, rollback, delete media/inquiries or read audit. Forged/revoked cookies fail.
- Save a draft, confirm public payload unchanged, publish, confirm web update without manually deploying.
- Two browser editors saving the same version produce a conflict, not a lost update.
- Publish a real member with consent and an alt-text image; confirm order/filtering; unpublish removes it.
- Toggle event CTA off: no event anchors in navbar/mobile/pillar/cases/members/footer. On: configured HTTPS destination.
- Submit a real inquiry: confirm DB/admin presence before email, then administrator notification and visitor acknowledgement. Test retry with provider disabled.
- Upload each allowed format; reject SVG and >10 MB; verify metadata completion, alt-text gate and referenced deletion guard.
- Observe stale ticker timestamp/disclosure when providers are offline. Review market-data redistribution rights before launch.
- Publish SEO/route edits and confirm automatic Pages deployment, canonical HTML, sitemap, social metadata and real unknown-page 404. /admin/content direct load must work and be noindex.
- Disconnect API: public fallback renders, event actions disappear, inquiry/simulator report failure rather than fabricate success.
- Verify HTTPS Secure/HttpOnly cookies, exact CORS, Turnstile domain, proxy setting, security headers, no secrets in built JS, backups and restore rehearsal.

Do not mark live-provider or production acceptance complete until this checklist has been exercised with real environment credentials.
