/**
 * Stable build-time route manifest for the active KCF event microsite.
 *
 * Isolation contract:
 * - Kept dependency-free (no React/JSX) so `apps/web/scripts/generate-static-routes.mjs`
 *   can import it directly at build time to emit static HTML entrypoints for Cloudflare Workers.
 * - When scrapping this event for a new one, update `title`, `description`, `robots`,
 *   and `subroutes` here without touching host routing or build scripts.
 */
export const EVENT_BASE_PATH = "/event";

export const eventRouteManifest = {
  title: "KCF Recruitment | Every Heist Needs a Great Crew",
  description:
    "Recruitment protocol for Katalyst Consulting Forum (KCF KIIT). Explore crew tracks across Strategy, Creative, Tech, and Outreach and step into the mission.",
  robots: "noindex, nofollow",
  // Every subroute listed here emits `dist/event/<subroute>.html` during `npm run build:web`
  // so direct refreshes and deep links work cleanly under Cloudflare Workers `404-page` mode.
  subroutes: ["dashboard", "dashboard/login"],
};
