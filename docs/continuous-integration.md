# Continuous integration

GitHub Actions uses Node 24 and PostgreSQL 17. It installs the lockfile, applies
migrations, seeds, runs lint/typecheck/unit and real-database tests, verifies the
API in the local Cloudflare runtime, installs Chrome for Playwright, runs browser
workflows, and builds both applications/static routes.

Pull requests and non-main pushes stop after verification and require no
production credentials. On `main`, the path filter deploys only affected Workers.
API/database/contract changes migrate Neon through `DIRECT_DATABASE_URL`, deploy
and smoke-test `api.kcfkiit.in`; web deployment waits for that gate when both
changed, then builds current public content and smoke-tests `kcfkiit.in`.

Gmail transport tests inject HTTP fixtures; outbox tests inject a recording mail
sender. External Turnstile is replaced only in the browser test server. Test
databases are isolated and dropped after each suite. Traces/screenshots are
uploaded on failure. Credentialed provider smoke checks remain a release gate.

The lockfile overrides the legacy drizzle-kit development loader's esbuild to a patched version; verify db:generate and migrations when upgrading tooling.
