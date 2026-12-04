import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { adminPages } from "../src/features/member-website/admin/config/navigation.js";
import { taskPages } from "../src/features/member-website/tasks/config/navigation.js";
import { eventRouteManifest } from "../src/features/event/event.manifest.js";

const webDir = fileURLToPath(new URL("..", import.meta.url));
const wrangler = fileURLToPath(
  new URL("../../../node_modules/wrangler/bin/wrangler.js", import.meta.url),
);
const configPath = fileURLToPath(
  new URL("../wrangler.jsonc", import.meta.url),
);
const port = process.env.WEB_WORKER_TEST_PORT || "8789";
const origin = `http://127.0.0.1:${port}`;
const child = spawn(
  process.execPath,
  [
    wrangler,
    "dev",
    "--config",
    configPath,
    "--port",
    port,
    "--log-level",
    "error",
  ],
  {
    cwd: webDir,
    env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
    stdio: ["ignore", "pipe", "pipe"],
  },
);

let output = "";
for (const stream of [child.stdout, child.stderr])
  stream.on("data", (chunk) => {
    output = (output + chunk.toString()).slice(-12000);
  });

const delay = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

async function request(path) {
  return fetch(origin + path, { redirect: "manual" });
}

async function waitForWorker() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (child.exitCode !== null)
      throw new Error(`Web Worker exited before becoming ready\n${output}`);
    try {
      const response = await request("/");
      if (response.status === 200) return;
    } catch {
      // Wrangler is still starting.
    }
    await delay(500);
  }
  throw new Error(`Web Worker did not become ready\n${output}`);
}

try {
  await waitForWorker();

  for (const path of [
    "/",
    "/events",
    "/connect",
    "/privacy",
    "/terms",
    "/admin",
    "/admin/login",
    "/admin/dashboard",
    "/admin/content",
    "/tasks",
    "/tasks/login",
    "/tasks/overview",
    "/tasks/my-tasks",
    "/tasks/manage",
    "/tasks/reviews",
    "/tasks/reports",
    ...(eventRouteManifest.subdomain
      ? (eventRouteManifest.subroutes || []).map((route) => `/${route}`)
      : [
          "/event",
          ...(eventRouteManifest.subroutes || []).map(
            (route) => `/event/${route}`,
          ),
        ]),
  ]) {
    const response = await request(path);
    assert.equal(response.status, 200, `${path} returned ${response.status}`);
    if (path.startsWith("/admin") || path.startsWith("/tasks"))
      assert.match(await response.text(), /noindex, nofollow/);
    if (path === "/privacy") {
      const body = await response.text();
      assert.match(body, /Privacy Policy \| KCF KIIT/);
      assert.match(body, /Google User Data/);
    }
    if (path === "/terms") {
      const body = await response.text();
      assert.match(body, /Terms of Service \| KCF KIIT/);
      assert.match(body, /Acceptance of Terms/);
    }
  }

  if (eventRouteManifest.subdomain) {
    const legacyEventResponse = await request("/event");
    assert.equal(
      legacyEventResponse.status,
      404,
      `/event returned ${legacyEventResponse.status}, expected 404 when subdomain is configured`,
    );
  }

  const htmlAliases = [
    ["/admin/", "/admin"],
    ["/admin.html", "/admin"],
    ["/admin/login.html", "/admin/login"],
    ...Object.keys(adminPages).map((section) => [
      `/admin/${section}.html`,
      `/admin/${section}`,
    ]),
    ["/tasks/", "/tasks"],
    ["/tasks.html", "/tasks"],
    ["/tasks/login.html", "/tasks/login"],
    ...Object.keys(taskPages).map((section) => [
      `/tasks/${section}.html`,
      `/tasks/${section}`,
    ]),
  ];
  for (const [path, canonicalPath] of htmlAliases) {
    const response = await request(path);
    assert.equal(response.status, 307, `${path} returned ${response.status}`);
    assert.equal(
      new URL(response.headers.get("location"), origin).pathname,
      canonicalPath,
    );
  }

  const missing = await request("/definitely-not-a-real-route");
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /noindex, follow/);

  const missingAdmin = await request("/admin/not-a-real-route");
  assert.equal(missingAdmin.status, 404);

  const missingTasks = await request("/tasks/not-a-real-route");
  assert.equal(missingTasks.status, 404);

  console.log(
    "Web Worker public, admin, tasks, canonical and 404 routes passed",
  );
} finally {
  child.kill("SIGTERM");
}
