# Continuous integration

The repository uses GitHub Actions for code validation and Cloudflare Pages for
preview and production deployment. GitHub Actions does not deploy the website and
does not need a Cloudflare token.

## Mental model

Continuous integration (CI) means automatically checking every proposed code change
in a clean environment. The workflow lives at `.github/workflows/ci.yml`. GitHub
reads that file after it is pushed and creates an isolated Ubuntu runner for each
workflow run.

The workflow runs in three situations:

- `pull_request`: validate a change before it is merged.
- `push` to `main`: validate the exact commit used for production.
- `workflow_dispatch`: allow a manual run from the GitHub Actions page.

Only one current run per branch is useful. The concurrency rule cancels an older
unfinished run when a newer commit arrives on the same branch.

## Verification stages

1. `actions/checkout` copies the requested repository commit onto the runner.
2. `actions/setup-node` installs Node.js 24 and enables npm download caching.
3. `npm ci` recreates dependencies exactly from `package-lock.json`. Unlike
   `npm install`, it fails when `package.json` and the lockfile disagree.
4. `npm run lint` checks JavaScript and JSX rules without changing files.
5. `npm test` runs the DOM, route, SEO, and geometry contracts.
6. `npm run build` runs the real production build and generates the Home, Cases,
   Members, and 404 static documents.

Each command is a separate step so the GitHub interface identifies the failing
stage directly. A failure stops later steps and marks the check red.

## Relationship to Cloudflare

The two systems have separate responsibilities:

```text
Pull request / commit
  ├─ GitHub Actions → lint + test + build validation
  └─ Cloudflare Pages → preview or production build + deployment
```

The duplicated build is intentional. CI proves the project can build in a clean
environment; Cloudflare builds the artifact it actually publishes. Do not add a
Wrangler deploy command, Cloudflare API token, or deployment secret to this workflow
while the Pages Git integration owns deployment.

## GitHub setup after the first run

After pushing the workflow, open the repository on GitHub and select **Actions**.
Open **Code quality**, then confirm **Lint, test, and build** is green.

For a team workflow, protect `main` in repository settings:

1. Open **Settings → Branches** or **Settings → Rules → Rulesets**.
2. Create a rule targeting the default branch `main`.
3. Require a pull request before merging.
4. Require status checks to pass.
5. Select `Lint, test, and build` after its first workflow run has completed.
6. Also require the Cloudflare Pages deployment check if it appears as a selectable
   status check.

Branch protection is a GitHub repository setting, not a file in this repository.
Availability of individual rules can depend on the repository visibility and GitHub
plan. Even without protection, the workflow still reports failures; it simply cannot
prevent a direct push or merge by itself.

## Reading a failed run

Open **Actions → Code quality → failed run → Lint, test, and build**. Expand the first
red step and read the final error lines. Reproduce the same command locally, fix the
problem, commit, and push again. GitHub will start a new run automatically.
