# Web application

`apps/web` contains the React/Vite public website and the invitation-only
administration workspace. They share one browser application and deployment,
but remain separate features with independent UI ownership.

Server authorization, trusted provider access, and database work belong in
`apps/api`; placing code in the administration feature does not make browser
code private.

## Entry points and routing

| File                                      | Responsibility                                    |
| ----------------------------------------- | ------------------------------------------------- |
| `index.html`                              | Vite HTML entry                                   |
| `src/main.jsx`                            | React mount and browser router                    |
| `src/app/App.jsx`                         | Select public or administration application       |
| `src/app/AppProviders.jsx`                | Attach public content state only to public routes |
| `src/app/routes.js`                       | Shared route classification                       |
| `src/features/public-site/PublicSite.jsx` | Public layout and internal page selection         |
| `src/features/admin/AdminApp.jsx`         | Administration composition root                   |

The browser keeps public URLs stable. `/members` currently selects the Coming
Soon page internally without redirecting. The dormant member page and API remain
available for later activation.

## Structure

```text
src/
  app/
  features/
    public-site/
      PublicSite.jsx
      assets/
      components/
      config/
      content/
      lib/
      pages/
    admin/
      AdminApp.jsx
      components/
      config/
      hooks/
      layout/
      lib/
      pages/
      routes/
      styles/
  shared/
    api/
    components/
  styles/
    global.css
```

The ownership rule is:

```text
app -> features -> shared
```

- `app` connects application-wide pieces.
- `features/public-site` owns visitor screens, public content state, SEO, and
  presentation.
- `features/admin` owns the authenticated workspace and its page-specific UI.
- `shared` is used only when both features genuinely need the same primitive.
- features do not import each other's internal UI or state.
- shared code does not import either feature.

`public/` is different from `features/public-site`: it contains files served
directly by URL, while the feature directory contains application source.

## Public content flow

The public site starts from a validated generated snapshot. At runtime,
`ContentProvider` requests the current public API snapshot and refreshes on a
short interval and browser focus. The last valid content remains available
during transient failures.

Security-sensitive actions fail closed:

- a disabled or unverified event action does not render;
- inquiry submission reports API failure;
- simulator answers require server evaluation; and
- public payloads never contain answer keys or private recipients.

Static route generation produces route-specific HTML, canonical metadata,
sitemap output, and a real 404. It also produces a non-indexable shell for
`/admin/login` and every registered administration section. Cloudflare's
automatic HTML handling serves canonical extensionless admin URLs; no `_redirects`
rewrite is used for administration paths.

## Administration workspace

Each administration screen owns its private components and request actions:

```text
features/admin/pages/
  dashboard/
  content/
  media/
  inquiries/
  administrators/
  activity/
  jobs/
  sign-in/
```

Persistent navigation and framing belong in `layout`; controls reused across
multiple administration pages belong in `components`. Content field rendering
and revision logic remain inside the content page because that feature owns
them.

Client-side permission checks improve the experience but never replace API
authorization. Use predicate names such as `isOwner` for the current actor,
`ownerOnly` for navigation rules, and the literal role values `owner` or
`editor` for domain data.

### Authentication routes

`/admin/login` is the only unauthenticated administration route. `/admin`
canonically resolves to `/admin/dashboard`; registered administration sections
require a valid session. A protected deep link redirects to login with an
encoded `returnTo` value containing its path, query string, and hash. Before
Google OAuth begins, that value is restricted to a same-origin registered
`/admin/<section>` route. Invalid, external, login, and unknown targets fall
back to `/admin/dashboard`.

The validated target is passed to Better Auth as the complete OAuth callback
URL. Signing out uses the same login URL and preserves the current protected
location, so the next successful sign-in returns to that section. A `401` or
`403` from the session check means signed out; network and server failures show
a retryable session-check error instead of redirecting to login.

## File placement

| Question                                            | Location                         |
| --------------------------------------------------- | -------------------------------- |
| Does it compose the whole browser application?      | `src/app`                        |
| Is it a complete public or admin screen?            | The feature's `pages` directory  |
| Is it used only by one screen?                      | Beside that screen               |
| Is it persistent feature framing?                   | The feature's `layout` directory |
| Is it reused across several screens in one feature? | That feature's `components`      |
| Is it a plain feature-specific helper?              | That feature's `lib`             |
| Is it truly used by public and admin?               | `src/shared`                     |

Extract a component when it clarifies ownership or reuse, not to satisfy an
arbitrary one-function-per-file rule.

## Adding or changing a screen

### Public

1. add the page under `features/public-site/pages`;
2. register its internal route selection in `PublicSite.jsx`;
3. update route metadata and static route generation when the URL is crawlable;
4. add or update contracts and API routes for server-owned data; and
5. test direct navigation, SEO, fallback behavior, mobile layout, and keyboard
   use.

### Administration

1. add `features/admin/pages/<feature>/<Feature>Page.jsx`;
2. keep page-private components and actions beside it;
3. register the route in `features/admin/routes/AdminRoutes.jsx`;
4. add navigation metadata in `features/admin/config/navigation.js`;
5. add the matching API capability and server authorization; and
6. test owner/editor behavior, loading, errors, mutations, and unsaved work.

Human-facing labels do not need to duplicate backend route names. Keep the API
contract stable unless an explicit migration is planned.

## Local commands

Run from the repository root:

```sh
npm run dev
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build:web
npm run test:build
npm run test:web-worker-runtime
```

The frontend is JavaScript/JSX. It is verified through lint, DOM/SEO tests, Vite
builds, generated-output checks, and Playwright. Run the build and browser suite
sequentially because both use the generated content snapshot.

## UI and accessibility

Follow [frontend UI conventions](../../docs/ui-conventions.md). Use semantic
HTML, visible focus, native controls, stable role/name test locators, and
reduced-motion behavior. Responsive screenshot review and automation are useful
evidence, but they are not a full accessibility certification.

## Related documentation

- [Architecture](../../docs/architecture.md)
- [HTTP API](../../docs/api.md)
- [Local development](../../docs/development.md)
- [Testing](../../docs/testing.md)
- [Deployment](../../docs/deployment.md)
