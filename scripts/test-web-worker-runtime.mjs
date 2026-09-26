import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { adminPages } from "../apps/web/src/features/admin/config/navigation.js";

const wrangler = fileURLToPath(
  new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url),
);
const port = process.env.WEB_WORKER_TEST_PORT || "8789";
const origin = `http://127.0.0.1:${port}`;
const child = spawn(
  process.execPath,
  [
    wrangler,
    "dev",
    "--config",
    "apps/web/wrangler.jsonc",
    "--port",
    port,
    "--log-level",
    "error",
  ],
  {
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
    "/cases",
    "/admin",
    "/admin/login",
    "/admin/dashboard",
    "/admin/content",
  ]) {
    const response = await request(path);
    assert.equal(response.status, 200, `${path} returned ${response.status}`);
    if (path.startsWith("/admin"))
      assert.match(await response.text(), /noindex, nofollow/);
  }

  const htmlAliases = [
    ["/admin/", "/admin"],
    ["/admin.html", "/admin"],
    ["/admin/login.html", "/admin/login"],
    ...Object.keys(adminPages).map((section) => [
      `/admin/${section}.html`,
      `/admin/${section}`,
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

  console.log("Web Worker public, admin, canonical and 404 routes passed");
} finally {
  child.kill("SIGTERM");
}
