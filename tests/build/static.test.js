import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { adminPages } from "../../apps/web/src/features/member-website/admin/config/navigation.js";
import { ADMIN_LOGIN_PATH } from "../../apps/web/src/features/member-website/admin/config/routes.js";
import { taskPages } from "../../apps/web/src/features/member-website/tasks/config/navigation.js";
import { TASKS_LOGIN_PATH } from "../../apps/web/src/features/member-website/tasks/config/routes.js";
import { eventRouteManifest } from "../../apps/web/src/features/event/event.manifest.js";
const read = (name) =>
  readFile(new URL("../../apps/web/dist/" + name, import.meta.url), "utf8");
test("built routes contain canonical metadata, sitemap entries and safe JSON-LD", async () => {
  const sitemap = await read("sitemap.xml");
  const entries = JSON.parse(
    await readFile(
      new URL("../../.cache/published-seed.json", import.meta.url),
      "utf8",
    ),
  );
  const site = entries.find((e) => e.type === "site-settings").payload;
  const escape = (value) =>
    value
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  for (const entry of entries.filter((e) => e.type === "page")) {
    const page = entry.payload;
    const name = (page.path === "/" ? "index" : page.path.slice(1)) + ".html";
    const url = new URL(page.path, site.url + "/").href;
    if (entry.enabled === false || !page.enabled) {
      await assert.rejects(() => read(name), { code: "ENOENT" });
      assert.ok(!sitemap.includes(escape(url) + "</loc>"));
      continue;
    }
    const html = await read(name);
    assert.ok(html.includes("<title>" + escape(page.title) + "</title>"));
    assert.ok(html.includes('rel="canonical" href="' + escape(url) + '"'));
    assert.ok(sitemap.includes(escape(url) + "</loc>"));
    const data = JSON.parse(
      html.match(
        /id="route-structured-data" type="application\/ld\+json">(.*?)<\/script>/s,
      )[1],
    );
    assert.ok(data["@graph"].some((node) => node.url === url));
  }
});
test("admin and task workspace static fallbacks preserve public 404 and security headers", async () => {
  assert.match(await read("admin.html"), /noindex, nofollow/);
  assert.match(
    await read(`${ADMIN_LOGIN_PATH.slice(1)}.html`),
    /noindex, nofollow/,
  );
  for (const route of Object.keys(adminPages))
    assert.match(await read(`admin/${route}.html`), /noindex, nofollow/);

  assert.match(await read("tasks.html"), /noindex, nofollow/);
  assert.match(
    await read(`${TASKS_LOGIN_PATH.slice(1)}.html`),
    /noindex, nofollow/,
  );
  for (const route of Object.keys(taskPages))
    assert.match(await read(`tasks/${route}.html`), /noindex, nofollow/);

  if (eventRouteManifest.subdomain) {
    await assert.rejects(() => read("event.html"), { code: "ENOENT" });
    for (const subroute of eventRouteManifest.subroutes || []) {
      const clean = String(subroute).replace(/^\/+|\/+$/g, "");
      if (clean) assert.match(await read(`${clean}.html`), /<title>/);
    }
  } else {
    assert.match(await read("event.html"), /<title>/);
    for (const subroute of eventRouteManifest.subroutes || []) {
      const clean = String(subroute).replace(/^\/+|\/+$/g, "");
      if (clean) assert.match(await read(`event/${clean}.html`), /<title>/);
    }
  }

  const robots = await read("robots.txt");
  assert.match(robots, /Disallow: \/admin/);
  assert.match(robots, /Disallow: \/tasks/);

  assert.match(await read("404.html"), /noindex, follow/);
  await assert.rejects(() => read("_redirects"), { code: "ENOENT" });
  const headers = await read("_headers");
  assert.match(headers, /Content-Security-Policy:/);
  assert.match(headers, /frame-ancestors 'none'/);
});
test("public bundle and snapshot exclude private recipients", async () => {
  const entries = JSON.parse(
    await readFile(
      new URL("../../.cache/published-seed.json", import.meta.url),
      "utf8",
    ),
  );
  assert.ok(entries.some((e) => e.type === "home"));
  for (const entry of entries) {
    if (entry.type === "connect-page")
      assert.equal("notificationRecipients" in entry.payload, false);
  }
  const seed = JSON.parse(
    await readFile(
      new URL("../../apps/api/src/db/seed-content.json", import.meta.url),
      "utf8",
    ),
  );
  const privateRecipients = seed.find((e) => e.type === "connect-page").payload
    .notificationRecipients;
  assert.ok(Array.isArray(privateRecipients) && privateRecipients.length > 0);
  await assert.rejects(() => read("cases.html"), { code: "ENOENT" });
  assert.match(await read("events.html"), /Events &amp; Live Registrations \| KCF KIIT/);
  for (const name of await readdir(
    new URL("../../apps/web/dist/assets/", import.meta.url),
  )) {
    if (name.endsWith(".js")) {
      const bundle = await read("assets/" + name);
      assert.ok(
        !bundle.includes("simulator-case") && !bundle.includes("case-simulator"),
        "Removed Cases/simulator code must not ship in browser JS",
      );
    }
  }
});
