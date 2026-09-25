# KCF Consulting

React/Vite public website and invitation-only administration workspace, backed by Neon PostgreSQL and a Hono API on Cloudflare Workers.

## Local start

Requires Node.js 24, npm, and Docker Desktop/Compose.

```sh
npm ci
docker compose up -d
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run dev:all
```

On PowerShell, use `Copy-Item .env.example .env` instead of `cp`. Open [the website](http://localhost:5173) and [admin](http://localhost:5173/admin). API health: [ready](http://localhost:3001/health/ready). Seeding preserves existing entries and creates no fabricated members.

To sign in, configure a Google web OAuth client in `.env`, set its callback to `http://localhost:3001/api/v1/auth/callback/google`, then run:

```sh
npm run admin:invite -- your-google-email@example.com
```

Sign in within seven days. There is no development password or authentication bypass. The initial owner can invite editors/owners through Admin → admins. Both bootstrap and admin invitations queue an email; the API worker must be running to deliver it. Use localhost consistently during OAuth. Cloudinary and Gmail sender credentials are required for real uploads and email delivery; inquiries remain stored if email is unavailable. See [Gmail setup](docs/deployment.md#gmail-sender-setup) for the separate mail OAuth credentials.

## Daily workflow

For optional fictional local data, run `npm run db:demo`. This fills the member/team directory, demo cases, revision history, inquiries, media placeholders and a safely expired editor invitation. It preserves existing content, is repeatable, and refuses production/remote databases. Demo email jobs cannot send messages even when retried. Media placeholders are bundled local files, not CDN uploads. Never promote demo entries to production.

Admin → content → choose a collection → create/select → edit → Save draft → Publish saved revision. Order and enabled flags are versioned with the payload. Other users' changes produce a conflict instead of silently overwriting. Owners can restore and publish a historical revision.

Members, Teams, Case studies, Simulator cases and Radar hotspots have Active/Archived views shared by owners and editors. Archiving only cleans up the admin workspace; published content stays live. Restore from the archive before editing. Owners can delete entries from the website and inspect their retained, read-only histories in Deleted. Individual revisions cannot be deleted. Revision history shows who wrote, saved and published each revision using email addresses; unknown authors of legacy publications are labelled rather than inferred.

Site settings control every event CTA. Disabled actions are removed from the DOM; actions also fail closed while the public API is unavailable. Published content updates through the API (30-second browser refresh, short CDN cache); a queued Cloudflare hook refreshes static metadata and the bundled outage snapshot.

Members are public directory entries, not accounts. Connect is a real persisted inquiry form. Newsletter signup has been removed. Public content never includes simulator answer keys or private notification recipients.

## Commands

| Command                          | Purpose                                                    |
| -------------------------------- | ---------------------------------------------------------- |
| `npm run dev:all`                | API and Vite together                                      |
| `npm run db:migrate` / `db:seed` | Apply committed SQL / idempotent initial content           |
| `npm run db:generate`            | Generate SQL after changing Drizzle schema                 |
| `npm run lint` / `typecheck`     | Code and backend/shared type checks                        |
| `npm test`                       | PostgreSQL integration, SSR/DOM, SEO and geometry tests    |
| `npm run test:e2e`               | Real-browser admin/public flows and real session rejection |
| `npm run build`                  | Public snapshot, web/static routes, TypeScript API         |
| `npm start`                      | Compiled API; run migrations before starting               |

Browser tests use Chrome: `npx playwright install chrome`. Tests create and drop uniquely named `kcf_test_*` databases; never point `TEST_DATABASE_URL` at production.

See [frontend structure and learning guide](apps/web/README.md), [API development and structure](apps/api/README.md), [architecture and content inventory](docs/architecture.md), [deployment and provider setup](docs/deployment.md), [testing](docs/testing.md), and [CI](docs/continuous-integration.md).
