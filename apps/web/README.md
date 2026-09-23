# Frontend structure and learning guide

`apps/web` contains everything that runs in the browser: the public website and
the administration workspace. `apps/api` handles server requests, permissions,
database access, and background work. Admin is a different audience within the
same frontend application, so it belongs in `web`.

## Why the previous structure looked different

The public site used a **file-type structure**: most React UI lived in
`components/`, route screens lived in `pages/`, and helpers lived in `lib/`.
This is easy to navigate when a site is small.

Admin used a **feature structure**: its screens, styling, and helpers lived
together in `admin/`. Repository history records admin arriving with the backend,
then receiving later UI changes. Keeping that addition together was a reasonable
way to work on it without spreading admin files across the public site.

The difficulty was mixing those conventions as the application grew:

- `CasesPage` and `MembersPage` were in `components/`, while other full screens
  were in `pages/`.
- `AdminPanels.jsx` contained five unrelated screens, making a media change share
  a file with invitations, inquiries, activity, and jobs.
- The generic `api()` request function lived inside public content state. Admin
  imported that public module just to make authenticated requests.
- The root `App` combined public navigation, animations, and page routing with
  the decision to show admin. Public content polling also ran on admin routes.

Neither organizing style is inherently wrong. The goal of this change is clear
ownership and predictable locations at this application's current size.

## Current structure

```text
apps/web/
  index.html                    HTML entry; Vite starts at src/main.jsx
  public/                       Assets served by URL, such as /kcf-logo.png
  src/
    main.jsx                    Mount React and the browser router
    app/
      App.jsx                   Choose public site or admin workspace
      AppProviders.jsx          Attach public content state to public routes
      routes.js                 Shared definition of an admin URL
    features/
      public-site/
        PublicSite.jsx          Public layout, navigation, intros, and routing
        pages/                  Home, Cases, Members, Connect, Not Found
        components/             Public UI sections and supporting widgets
        content/                Content provider, hooks, fallback snapshot
        config/                 Site and route metadata
        lib/                    SEO, social links, globe geometry helpers
        assets/                 Assets owned by the public feature
      admin/
        AdminApp.jsx            Small composition root for the admin feature
        routes/                 Select the page for the current admin URL
        layout/                 Persistent shell, sidebar, top bar, workspace
        components/             UI reused by multiple admin pages
        pages/
          dashboard/           Page plus its private panels and model
          content/             Page, editors, fields, hooks, and API actions
          media/               Page, cards, upload form, and API actions
          inquiries/           Page and inquiry card
          administrators/      Page, account cards, and invitation form
          activity/            Page and activity event
          jobs/                Page and job card
          sign-in/             Signed-out admin screen
        hooks/                  State shared by the admin shell and routes
        config/                 Workspace navigation labels and permissions
        lib/                    Formatting and search helpers
        styles/                 Admin-scoped styling split by concern
    shared/
      api/client.js             Request helper used by both features
      components/Turnstile.jsx  Verification widget used by both features
    styles/
      global.css                Tailwind import and site-wide base styles
```

`public/` and `features/public-site/` have different purposes: `public/` contains
files served directly, while `features/public-site/` contains application code
for visitors. Admin styles remain inside admin because that feature owns them.
The two features follow the same organizing rules without needing identical,
empty subfolders.

## How to decide where a file belongs

| Question                                          | Location                       | Example                             |
| ------------------------------------------------- | ------------------------------ | ----------------------------------- |
| Does it start or connect application-wide pieces? | `app/`                         | Choosing admin versus public routes |
| Is it a complete screen?                          | That feature's `pages/<name>/` | `admin/pages/media/MediaPage.jsx`   |
| Is it used only by that screen?                   | Beside the page that owns it   | `media/MediaUploadForm.jsx`         |
| Is it UI reused by multiple admin screens?        | That feature's `components/`   | Admin search and status controls    |
| Is it persistent page framing?                    | That feature's `layout/`       | Admin sidebar and top bar           |
| Is it plain calculation or formatting?            | That feature's `lib/`          | Admin date formatting               |
| Do both features actually use it?                 | `shared/`                      | The API client                      |

A **page is still a React component**. Calling it a page describes its role as a
screen. A smaller component represents a part of a screen. A function used only
by one page stays beside that page, so a developer can understand and change the
feature without searching unrelated root folders. Extract it when doing so makes
the page easier to understand; there is no requirement for one file per function.

`layout/` is intentionally small. These components form the persistent frame
around every authenticated page: the shell, sidebar, top bar, and workspace.
Putting them inside one page would give that page false ownership, while putting
them in `components/` would hide their application-level role. If admin later
loses its shared frame, the folder can be dissolved; today it expresses a real
boundary.

`lib` means ordinary helper code. A React **provider** supplies state to its child
components; the public content provider supplies published content and freshness
information. `shared` means used across feature boundaries, not simply useful or
generic sounding.

The dependency direction is:

```text
app -> features -> shared
```

Admin and public-site should not import each other's UI or internal state.
Move code into `shared` when both genuinely need it. Shared code should not
import either feature. These are documented design conventions, not compiler
enforcement. Explicit `.jsx` and `.js` imports make each dependency easy to find.

## Follow a real operation

For a signed media upload:

1. `admin/pages/media/MediaPage.jsx` collects the file and metadata in the browser.
2. `shared/api/client.js` sends the request to `/api/v1/admin/media/sign`.
3. In `apps/api`, the admin router authenticates the request before it reaches
   `modules/media/media.admin.routes.ts`.
4. `modules/media/media.service.ts` validates upload input, records the pending
   asset, and creates the provider signature. The browser then uploads to
   Cloudinary and calls the completion endpoint.

The frontend controls the experience; the API controls trusted operations.
Hiding an owner-only button helps users understand their permissions, but server
permission checks enforce them. Moving files into an `admin` folder does not
make browser code private or create a security boundary.

## Adding or changing a screen

For a new public screen, add its page under `public-site/pages` and register the
route in `PublicSite.jsx`. For a new admin screen, create
`admin/pages/<feature>/<Feature>Page.jsx`, keep its private pieces beside it, then
connect the page in `admin/routes/AdminRoutes.jsx` and its navigation metadata in
`admin/config/navigation.js`. Put any required server endpoint in the matching
API feature. Keep existing backend URL names, such as `/admin/invites`, distinct
from human-facing labels such as "Team access".

For existing work, start at the screen: media UI changes belong in
`admin/pages/media`, public footer changes in the public `Footer`, and editor
field changes in `admin/pages/content`. A change to the shared request helper can
affect both features, so it deserves broader verification.

Permission booleans use predicate names such as `isOwner`. Navigation metadata
uses `ownerOnly` because it describes a page rule. The role value from the API
remains the domain string `"owner"`. These names separate a fact about the signed
in user from a rule about a page and from the persisted role value.

## What makes this suitable for production work

Folders help developers find and safely change code. Production quality also
depends on validated input, server authorization, reliable persistence, useful
error handling, accessibility, and tests. More folders alone do not provide those
properties. This layout keeps one frontend build and deployment; separate
deployments can be considered if the areas later need independent release cycles.

Run from the repository root:

```sh
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm run test:build
npm run test:e2e
```

The existing TypeScript check covers the backend and shared TypeScript code.
This frontend is JavaScript/JSX and is checked through lint, the Vite build,
DOM/SEO tests, and browser tests. Run the production build before browser tests,
not at the same time: the build rewrites their shared content snapshot.

The [API guide](../api/README.md) explains the corresponding server structure;
[testing](../../docs/testing.md) explains database and browser prerequisites.
