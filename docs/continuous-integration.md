# Continuous integration

GitHub Actions uses Node 24 and PostgreSQL 17. It installs the lockfile, applies migrations, seeds, runs lint/typecheck/unit and real-database tests, installs Chrome for Playwright, runs the browser workflows, and builds both applications/static routes.

CI has no production credentials and does not deploy or contact Google/Cloudinary/Gmail. Gmail transport tests inject HTTP fixtures; outbox integration tests inject a recording mail sender. External Turnstile is replaced only in the browser test server. Test databases are isolated and dropped after each suite. Traces/screenshots are uploaded on failure. Provider smoke checks in testing.md remain a release gate.

The lockfile overrides the legacy drizzle-kit development loader's esbuild to a patched version; verify db:generate and migrations when upgrading tooling.
