# KCF Consulting

KCF Consulting is a content-managed public website with an invitation-only
administration workspace. The repository is an npm monorepo containing a React
frontend, a Hono API, shared validation contracts, PostgreSQL persistence, and
Cloudflare Worker deployment configuration.

## System overview

| Area           | Technology                                              | Responsibility                                                                             |
| -------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Public website | React 19, Vite, Cloudflare Workers static assets        | Public pages, SEO output, simulator, member content, and inquiry submission                |
| Administration | React 19 in the same web application                    | Drafting, publishing, media, inquiries, access, audit, and job management                  |
| API            | Hono on Cloudflare Workers                              | Authentication, authorization, content, media, inquiries, integrations, and scheduled jobs |
| Database       | PostgreSQL, Drizzle ORM, Neon, Hyperdrive               | Content history, users, sessions, inquiries, audit records, and durable outbox jobs        |
| Integrations   | Google OAuth, Gmail API, Cloudinary, Turnstile, Finnhub | Sign-in, transactional email, media, abuse prevention, and market data                     |

The production topology targets two Workers:

- `kcf-website` serves `kcfkiit.in`.
- `kcf-api` serves `api.kcfkiit.in`.

Deployment configuration is committed, but a successful configuration does not
by itself prove that production is live. Confirm deployment state with the
release and smoke-test procedures in
[the deployment guide](docs/deployment.md).

## Prerequisites

- Node.js 24
- npm
- Docker Desktop or another Docker Compose implementation
- Google Chrome when running the browser test suite

## Quick start

```sh
npm ci
docker compose up -d
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run dev:all
```

On PowerShell, copy the environment file with:

```powershell
Copy-Item .env.example .env
```

Local services:

| Service        | URL                                |
| -------------- | ---------------------------------- |
| Public website | http://localhost:5173              |
| Administration | http://localhost:5173/admin        |
| API readiness  | http://localhost:3001/health/ready |

The default environment is sufficient for local content development. Google
sign-in, Cloudinary uploads, and real Gmail delivery require provider
credentials. See [local development](docs/development.md) and
[configuration](docs/configuration.md) before enabling those integrations.

## Common commands

| Command                           | Purpose                                                       |
| --------------------------------- | ------------------------------------------------------------- |
| `npm run dev:all`                 | Run the Node API adapter and Vite frontend                    |
| `npm run dev`                     | Run only the frontend                                         |
| `npm run server`                  | Run only the Node API adapter                                 |
| `npm run db:migrate`              | Apply committed database migrations                           |
| `npm run db:seed`                 | Insert the checked-in, idempotent base content                |
| `npm run db:demo`                 | Add fictional local-only demonstration data                   |
| `npm run admin:invite -- <email>` | Create or refresh an administrator invitation                 |
| `npm run lint`                    | Run Oxlint across application, package, test, and script code |
| `npm run typecheck`               | Run the repository TypeScript check                           |
| `npm test`                        | Run unit, DOM, HTTP, and PostgreSQL integration tests         |
| `npm run test:worker-runtime`     | Verify the API in the local Workers runtime                   |
| `npm run test:e2e`                | Run Playwright browser workflows                              |
| `npm run build`                   | Build the frontend, static routes, and Node API output        |
| `npm run test:build`              | Verify generated static output                                |
| `npm run build:workers`           | Build the project and dry-run the API Worker bundle           |

Never run `db:demo` against a shared or production database. The script contains
explicit safety checks, but operators remain responsible for verifying
`DATABASE_URL` before any database command.

## Documentation

Start with the [documentation index](docs/README.md).

- [Local development](docs/development.md)
- [Configuration reference](docs/configuration.md)
- [System architecture](docs/architecture.md)
- [HTTP API](docs/api.md)
- [Testing strategy](docs/testing.md)
- [Continuous integration](docs/continuous-integration.md)
- [Deployment](docs/deployment.md)
- [Operations](docs/operations.md)
- [Frontend conventions](docs/ui-conventions.md)
- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)

Component-specific guidance is available in the
[web application README](apps/web/README.md) and
[API README](apps/api/README.md).
