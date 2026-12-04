/**
 * Stable build-time & runtime route manifest for the active KCF event microsite.
 *
 * Isolation contract:
 * - Kept dependency-free (no React/JSX) so `apps/web/scripts/generate-static-routes.mjs`
 *   can import it directly at build time to emit static HTML entrypoints for Cloudflare Workers.
 * - All subdomain & path helpers live here so taking down the event later only requires
 *   updating this manifest, `apps/web/wrangler.jsonc`, and `apps/api/wrangler.jsonc`.
 */
export const EVENT_BASE_PATH = "/event";
export const EVENT_SUBDOMAIN = "recruitment.kcfkiit.in";
export const EVENT_PUBLIC_ORIGIN = `https://${EVENT_SUBDOMAIN}`;
export const MAIN_SITE_HOST = "kcfkiit.in";
export const MAIN_SITE_ORIGIN = `https://${MAIN_SITE_HOST}`;

export function isEventHost(hostname) {
  const host =
    hostname ??
    (typeof window !== "undefined" ? window.location.hostname : "");
  return Boolean(
    EVENT_SUBDOMAIN && String(host).toLowerCase() === EVENT_SUBDOMAIN,
  );
}

export function isMainSiteHost(hostname) {
  const host =
    hostname ??
    (typeof window !== "undefined" ? window.location.hostname : "");
  return String(host).toLowerCase() === MAIN_SITE_HOST;
}

export function getEventBasePath(hostname) {
  return isEventHost(hostname) ? "" : EVENT_BASE_PATH;
}

export function eventPath(subpath = "", hostname) {
  const base = getEventBasePath(hostname);
  const clean = String(subpath || "").replace(/^\/+/, "");
  if (!clean) return base || "/";
  return `${base}/${clean}`;
}

export const eventRouteManifest = {
  title: "KCF Recruitment | Every Heist Needs a Great Crew",
  description:
    "Recruitment protocol for Katalyst Consulting Forum (KCF KIIT). Explore crew tracks across Strategy, Creative, Tech, and Outreach and step into the mission.",
  robots: "noindex, nofollow",
  // When set, `generate-static-routes.mjs` also emits root-level `<subroute>.html`
  // files (e.g. `dist/dashboard.html`) so direct refreshes on the event subdomain
  // work cleanly under Cloudflare Workers `404-page` mode.
  subdomain: EVENT_SUBDOMAIN,
  // Every subroute listed here emits `dist/event/<subroute>.html` during `npm run build:web`
  // so direct refreshes and deep links work cleanly under Cloudflare Workers `404-page` mode.
  subroutes: ["dashboard", "dashboard/login"],
};
