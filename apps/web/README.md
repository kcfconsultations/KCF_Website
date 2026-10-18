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

## Public homepage architecture & components

The public landing page (`HomePage.jsx`, `data-page="home"`) is structured as a high-performance quantitative strategy showcase. It composes four primary feature windows in an authoritative dark theme (`#070709`, `#0c0c11`):

```text
HomePage
├── Hero (CatalystEmberCanvas + 3D Spotlight Headline + RadarVisual)
├── AboutSection
│   ├── AboutCharterWindow (Founding Thesis + 3 Tenets + SectionTitleUnderline)
│   └── AboutMachineWindow (4 Proof-of-Work Metrics + 2 Advisory Wings + SectionTitleUnderline)
├── StrategicDomainsAccordion (3D Rotating Spindle Cylinders + Parchment Codex + SectionTitleUnderline)
└── CallToAction (Conviction Closing Card + SectionTitleUnderline)
```

### 1. Hero & Interactive Visuals (`Hero.jsx`)
- **Interactive 3D Spotlight Headline**: Follows the Stitch quantitative aesthetic with a radial cursor spotlight glow. Computes normalized mouse coordinates on cursor hover to drive dynamic 3D perspective tilt angles (`--tilt-x`, `--tilt-y`), multi-layer directional extrusion shadows (`--shadow-x1`, `--shadow-y1`, etc.), and a localized crimson aura on `"meaningful work"`. Text is split into sibling spotlight spans to prevent background-clip rasterization artifacts in Blink/WebKit.
- **Catalyst Ember Canvas (`CatalystEmberCanvas.jsx`)**: Renders 65 kinetic embers with sinusoidal drift, thermal cursor attraction, proximity scarlet synapses, and spark burst emission on mouse movement and clicks.
- **Interactive 3D Radar (`RadarVisual.jsx`)**: Three.js globe calibrated to the physical globe stand (`globe-stand.png`), featuring orthographic camera alignment, drag/spin physics, and interactive marker hotspots.

### 2. About Section & Proof of Work (`AboutSection.jsx`)
- **Ethos & Charter (`AboutCharterWindow.jsx`)**: Displays the "Founding Thesis" manifesto card alongside three core operating tenets: *First-Principles Rigor*, *72-Hour Sprint Velocity*, and *Autonomous Meritocracy*.
- **The Advisory Machine (`AboutMachineWindow.jsx`)**: Showcases four high-contrast impact metrics (Client Engagements, Podium Trophies, Cohort Selectivity, Student-Governed) and dual advisory wings (*Client Advisory Desk* and *The Strategy Foundry*).

### 3. Strategic Domains 3D Codex (`StrategicDomainsAccordion.jsx`)
- **Physical 3D Rotating Spindle Cylinder (`RollerSpindle3D`)**: An interactive 7-domain accordion (Web Dev, Public Relations, Finance, Marketing, UI/UX Systems, Creative, Operations).
- **Physical Unspooling Simulation**: As a domain opens, the 16-facet radial cylinder physically rotates 720° along its vertical Y-axis while traveling across the viewport. Synchronized top and bottom spiral coils spin in unison.
- **Parchment Codex & Trailing Shadow**: Revealing content unrolls as aged parchment with burned ember borders (`#ff4518`), accompanied by a dynamic trailing contact shadow (`.roller-trailing-shadow`).
- **Zero Sequential Numbering**: All sequential number badges (`01`, `02`, etc.) are omitted across closed spines, domain pills, and open parchment headers to focus on qualitative capability craft.

### 4. Theme-Accurate Architectural Underlines (`SectionTitleUnderline.jsx`)
All major section headings utilize a unified architectural underline system:
- **Active Lead Bar**: 44px glowing gradient bar (`#ff4518` to `#ff884d`).
- **Ember Apex Anchor**: 3px centered glowing dot (`#ff544a`).
- **Guide Track**: 140px fading architectural guide line (`#27272a`).

### 5. Smooth Viewport Scroll-Reveal Engine (`useScrollReveal.js`)
- Viewport intersection tracking via native `IntersectionObserver` with an SSR/reduced-motion safe initial state to eliminate cascading re-render warnings.
- GPU-accelerated CSS transition utilities:
  - `.scroll-reveal`: 18px translateY rise with opacity fade-in.
  - `.scroll-reveal-left`: 24px translateX slide-in from the left.
  - `.scroll-reveal-scale`: Subtle scale-up from 0.96 to 1.0.
  - `.stagger-1` through `.stagger-7`: 60ms progressive stagger intervals.
- Automatic disabling of transitions when `@media (prefers-reduced-motion)` is active.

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
