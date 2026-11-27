import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const apiDir = fileURLToPath(new URL("..", import.meta.url));
const wrangler = fileURLToPath(
  new URL("../../../node_modules/wrangler/bin/wrangler.js", import.meta.url),
);
const configPath = fileURLToPath(
  new URL("../wrangler.jsonc", import.meta.url),
);

const child = spawn(
  process.execPath,
  [
    wrangler,
    "dev",
    "--config",
    configPath,
    "--port",
    "8788",
    "--test-scheduled",
    "--var",
    "NODE_ENV:development",
  ],
  {
    cwd: apiDir,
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

async function waitForWorker() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (child.exitCode !== null)
      throw new Error(`Worker exited before becoming ready\n${output}`);
    try {
      const response = await fetch("http://127.0.0.1:8788/health/live");
      if (response.ok) return response;
    } catch {
      // Wrangler is still starting.
    }
    await delay(500);
  }
  throw new Error(`Worker did not become ready\n${output}`);
}

try {
  const live = await waitForWorker();
  assert.deepEqual(await live.json(), { status: "ok" });

  const ready = await fetch("http://127.0.0.1:8788/health/ready");
  assert.equal(ready.status, 200, await ready.text());

  const scheduled = await fetch(
    "http://127.0.0.1:8788/__scheduled?cron=0%201%20*%20*%20SUN",
  );
  assert.equal(scheduled.status, 200, await scheduled.text());
  console.log("Worker fetch, Hyperdrive readiness and scheduled retention passed");
} finally {
  child.kill("SIGTERM");
}
