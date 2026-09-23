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

`tests/backend-http.test.ts` separately checks HTTP composition with injected
dependencies: authentication across admin features, origin/CORS handling, the raw
Better Auth request stream, health routing, and uncached parser/404 errors. These
checks reject unexpected database calls; domain behavior remains covered by the
PostgreSQL integration tests.

Browser tests run a separate Vite/API pair on 5175/3011. They use actual Better Auth database sessions with signed cookies. Only the external Turnstile challenge is a fixture; there is no production auth bypass. Tests publish content, disable/enable event links, create a visible member, answer a simulator, submit/manage an inquiry, check mobile overflow, and reject forged/revoked sessions. Google identity exchange and real Cloudinary/Gmail delivery require credentials and are deployment smoke checks, not mocked success claims.

Run the build and browser suite sequentially, not concurrently. `npm run build` regenerates `.cache/published-seed.json`, which the Vite development server imports. Rewriting it while Playwright is running can trigger a full page reload and invalidate the active test interaction.

Gmail tests use injected HTTP fixtures to verify MIME encoding, header-injection rejection, token refresh/cache, error redaction and retry classification. Database tests check atomic invitation/outbox commits, reissued/revoked/accepted/expired invitation suppression, inquiry recipients and Reply-To, retry timing, permanent failures and Gmail response ID persistence. No Gmail credentials or external mail sends are required for `npm test`.

The admin redesign browser workflow captures all seven workspace pages and sign-in at desktop and 390px widths in `output/playwright/admin-*-desktop.png` and `admin-*-mobile.png`. It exercises media search/metadata/references, destructive cancellation, inquiry status/search/CSV export, invitation creation/revocation, activity search, failed-job retry, preservation of open content drafts during search, and sign-out. Fixtures are isolated database records; the test server does not run an email/deployment worker. Existing workflows continue to verify owner/editor restrictions, shared archive/deletion, attribution, conflicts, history restoration and unsaved-work guards. Screenshots are review artifacts rather than pixel-baseline assertions.

## Staging/production smoke checklist

- Content collections: archive an entry as an editor, confirm another account sees it in Archived and the website remains unchanged; restore it, then delete as owner and confirm it disappears publicly while Deleted retains read-only revisions. Editor deletion and per-revision deletion must fail.
- Attribution: save a draft with one account and publish with another. History must retain the writer and publisher emails separately across later edits, unpublish and rollback. Legacy missing writers should say Unknown; author emails must not appear in public API snapshots.

- Health live/ready succeed; unknown API routes return JSON 404.
- An uninvited Google account cannot finish login; invited owner can. Expired invite and disabled user fail.
- Editor cannot invite, change global settings, rollback, delete media/inquiries or read audit. Forged/revoked cookies fail.
- Save a draft, confirm public payload unchanged, publish, confirm web update without manually deploying.
- Two browser editors saving the same version produce a conflict, not a lost update.
- Publish a real member with consent and an alt-text image; confirm order/filtering; unpublish removes it.
- Toggle event CTA off: no event anchors in navbar/mobile/pillar/cases/members/footer. On: configured HTTPS destination.
- Submit a real inquiry: confirm DB/admin presence before email, then administrator notification and visitor acknowledgement. Test retry with provider disabled.
- Invite a controlled owner/editor Google account: confirm the email's role, expiry, sign-in address and frontend admin URL; verify the invited account can sign in. Revoke before processing and confirm no invitation email is sent. Check Gmail Sent and Admin → Jobs; API acceptance alone does not prove inbox delivery.
- Upload each allowed format; reject SVG and >10 MB; verify metadata completion, alt-text gate and referenced deletion guard.
- Observe stale ticker timestamp/disclosure when providers are offline. Review market-data redistribution rights before launch.
- Publish SEO/route edits and confirm automatic Pages deployment, canonical HTML, sitemap, social metadata and real unknown-page 404. /admin/content direct load must work and be noindex.
- Disconnect API: public fallback renders, event actions disappear, inquiry/simulator report failure rather than fabricate success.
- Verify HTTPS Secure/HttpOnly cookies, exact CORS, Turnstile domain, proxy setting, security headers, no secrets in built JS, backups and restore rehearsal.

Do not mark live-provider or production acceptance complete until this checklist has been exercised with real environment credentials.
