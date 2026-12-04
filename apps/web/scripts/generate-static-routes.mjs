import "dotenv/config";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { adminPages } from "../src/features/member-website/admin/config/navigation.js";
import { ADMIN_LOGIN_PATH } from "../src/features/member-website/admin/config/routes.js";
import {
  EVENTS_PAGE_META,
  PRIVACY_POLICY_META,
  TERMS_OF_SERVICE_META,
} from "../src/features/public-website/config/site.js";
import {
  PRIVACY_POLICY_INTRO,
  PRIVACY_POLICY_SECTIONS,
  PRIVACY_POLICY_UPDATED,
} from "../src/features/public-website/pages/privacy/privacy-content.js";
import {
  TERMS_INTRO,
  TERMS_SECTIONS,
  TERMS_UPDATED,
} from "../src/features/public-website/pages/terms/terms-content.js";
import { renderStaticSeo } from "../src/features/public-website/lib/seo.js";
import { taskPages } from "../src/features/member-website/tasks/config/navigation.js";
import { TASKS_LOGIN_PATH } from "../src/features/member-website/tasks/config/routes.js";
import { eventRouteManifest } from "../src/features/event/event.manifest.js";

const dist = new URL("../dist/", import.meta.url);
const entries = JSON.parse(
  await readFile(
    new URL("../../../.cache/published-seed.json", import.meta.url),
    "utf8",
  ),
);
const site = entries.find((e) => e.type === "site-settings").payload;
const contentRoutes = entries
  .filter((e) => e.type === "page" && e.enabled !== false && e.payload.enabled)
  .map((e) => e.payload);
const routes = [
  ...contentRoutes,
  EVENTS_PAGE_META,
  PRIVACY_POLICY_META,
  TERMS_OF_SERVICE_META,
];
const baseHtml = await readFile(new URL("index.html", dist), "utf8");
const seoBlock = /<!-- route-seo:start -->[\s\S]*?<!-- route-seo:end -->/;
if (!seoBlock.test(baseHtml)) throw new Error("Route SEO markers missing");

const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function renderStaticLegalFallback(title, updated, intro, sections) {
  const sectionsHtml = sections
    .map((section) => {
      const paragraphs = (section.paragraphs || [])
        .map((p) => `<p>${escape(p)}</p>`)
        .join("");
      const bullets = section.bullets
        ? `<ul>${section.bullets
            .map(
              (b) =>
                `<li><strong>${escape(b.label)}:</strong> ${escape(b.text)}</li>`,
            )
            .join("")}</ul>`
        : "";
      return `<section id="${escape(section.id)}"><h2>${escape(section.title)}</h2>${paragraphs}${bullets}</section>`;
    })
    .join("");

  return `<main><article><header><h1>${escape(title)}</h1><p>Last updated: ${escape(updated)}</p><p>${escape(intro)}</p></header>${sectionsHtml}</article></main>`;
}

for (const route of routes) {
  const name =
    route.path === "/" ? "index.html" : route.path.slice(1) + ".html";
  let html = baseHtml.replace(seoBlock, renderStaticSeo(route, site));
  if (route.path === PRIVACY_POLICY_META.path) {
    html = html.replace(
      '<div id="root"></div>',
      `<div id="root">${renderStaticLegalFallback("Privacy Policy", PRIVACY_POLICY_UPDATED, PRIVACY_POLICY_INTRO, PRIVACY_POLICY_SECTIONS)}</div>`,
    );
  } else if (route.path === TERMS_OF_SERVICE_META.path) {
    html = html.replace(
      '<div id="root"></div>',
      `<div id="root">${renderStaticLegalFallback("Terms of Service", TERMS_UPDATED, TERMS_INTRO, TERMS_SECTIONS)}</div>`,
    );
  }
  await writeFile(new URL(name, dist), html);
}

await writeFile(
  new URL("sitemap.xml", dist),
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    [
      ...contentRoutes,
      EVENTS_PAGE_META,
      PRIVACY_POLICY_META,
      TERMS_OF_SERVICE_META,
    ]
      .map(
        (r) =>
          "<url><loc>" +
          escape(new URL(r.path, site.url + "/").href) +
          "</loc></url>",
      )
      .join("") +
    "</urlset>",
);

const robotsLines = [
  "User-agent: *",
  "Allow: /",
  "Disallow: /admin",
  "Disallow: /tasks",
  ...(eventRouteManifest.subdomain ? ["Disallow: /dashboard"] : []),
  `Sitemap: ${site.url}/sitemap.xml`,
];
await writeFile(new URL("robots.txt", dist), robotsLines.join("\n") + "\n");

const adminHtml = baseHtml.replace(
  seoBlock,
  '<title>KCF Administration</title><meta name="robots" content="noindex, nofollow" />',
);
await writeFile(new URL("admin.html", dist), adminHtml);
const adminDirectory = new URL("admin/", dist);
await mkdir(adminDirectory, { recursive: true });
await Promise.all(
  [ADMIN_LOGIN_PATH.slice("/admin/".length), ...Object.keys(adminPages)].map(
    (route) => writeFile(new URL(route + ".html", adminDirectory), adminHtml),
  ),
);

const tasksHtml = baseHtml.replace(
  seoBlock,
  '<title>KCF Tasks &amp; Contributions</title><meta name="robots" content="noindex, nofollow" />',
);
await writeFile(new URL("tasks.html", dist), tasksHtml);
const tasksDirectory = new URL("tasks/", dist);
await mkdir(tasksDirectory, { recursive: true });
await Promise.all(
  [TASKS_LOGIN_PATH.slice("/tasks/".length), ...Object.keys(taskPages)].map(
    (route) => writeFile(new URL(route + ".html", tasksDirectory), tasksHtml),
  ),
);

const eventTitle = escape(eventRouteManifest.title || "KCF Event");
const eventDescription = escape(
  eventRouteManifest.description ||
    "Katalyst Consulting Forum (KCF KIIT) event page.",
);
const eventRobots = escape(eventRouteManifest.robots || "noindex, nofollow");
const eventHtml = baseHtml.replace(
  seoBlock,
  `<title>${eventTitle}</title><meta name="description" content="${eventDescription}" /><meta name="robots" content="${eventRobots}" />`,
);
const eventSubroutes = Array.isArray(eventRouteManifest.subroutes)
  ? eventRouteManifest.subroutes
      .map((route) => String(route).replace(/^\/+|\/+$/g, ""))
      .filter(Boolean)
  : [];
if (eventRouteManifest.subdomain) {
  // When hosted on a dedicated event subdomain (e.g. recruitment.kcfkiit.in),
  // emit ONLY root-level `<subroute>.html` (e.g. `dist/dashboard.html`) so
  // `kcfkiit.in/event` returns a true HTTP 404 in production while direct
  // refreshes on the subdomain work under `404-page` mode.
  await Promise.all(
    eventSubroutes.map(async (route) => {
      const target = new URL(route + ".html", dist);
      await mkdir(new URL(".", target), { recursive: true });
      await writeFile(target, eventHtml);
    }),
  );
} else {
  await writeFile(new URL("event.html", dist), eventHtml);
  if (eventSubroutes.length > 0) {
    const eventDirectory = new URL("event/", dist);
    await mkdir(eventDirectory, { recursive: true });
    await Promise.all(
      eventSubroutes.map(async (route) => {
        const target = new URL(route + ".html", eventDirectory);
        await mkdir(new URL(".", target), { recursive: true });
        await writeFile(target, eventHtml);
      }),
    );
  }
}

await writeFile(
  new URL("404.html", dist),
  '<!doctype html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>' +
    escape(site.copy.notFoundTitle) +
    '</title><meta name="robots" content="noindex, follow"/></head><body><main><h1>' +
    escape(site.copy.notFoundTitle) +
    "</h1><p>" +
    escape(site.copy.notFoundDescription) +
    '</p><a href="/">' +
    escape(site.copy.notFoundAction) +
    "</a></main></body></html>",
);

const apiOrigin = process.env.VITE_API_BASE_URL
  ? new URL(process.env.VITE_API_BASE_URL).origin
  : "";
const policy =
  "default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://res.cloudinary.com " +
  new URL(site.url).origin +
  "; connect-src 'self' " +
  apiOrigin +
  " https://api.cloudinary.com https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

await writeFile(
  new URL("_headers", dist),
  "/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n\n/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(self), microphone=(), geolocation=()\n  Content-Security-Policy: " +
    policy +
    "\n",
);
