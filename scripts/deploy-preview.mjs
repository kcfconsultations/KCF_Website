import { spawnSync } from "node:child_process";

// Default to live production API, but allow overriding via environment variable
const apiOrigin = (
  process.env.VITE_API_BASE_URL ||
  process.env.PRODUCTION_API_ORIGIN ||
  "https://api.kcfkiit.in"
).replace(/\/$/, "");
const turnstileSiteKey = process.env.VITE_TURNSTILE_SITE_KEY || "";

console.log("=========================================================");
console.log("🚀 KCF Preview Frontend Deployment");
console.log(`📡 Target API Origin: ${apiOrigin}`);
console.log("🛠️  Target Worker:     kcf-website-preview (*.workers.dev)");
console.log("=========================================================\n");

// Step 1: Build the web frontend with preview environment variables
console.log("📦 Building web application for preview...");
const buildEnv = {
  ...process.env,
  PUBLIC_API_URL: apiOrigin,
  VITE_API_BASE_URL: apiOrigin,
  ...(turnstileSiteKey ? { VITE_TURNSTILE_SITE_KEY: turnstileSiteKey } : {}),
};

const buildResult = spawnSync("npm run build:web", {
  stdio: "inherit",
  shell: true,
  env: buildEnv,
});

if (buildResult.status !== 0) {
  console.error("\n❌ Build failed. Aborting deployment.");
  process.exit(buildResult.status || 1);
}

// Step 2: Deploy to Cloudflare Worker under the preview environment
console.log("\n☁️ Deploying to Cloudflare Preview Worker (env: preview)...");
const extraArgs = process.argv.slice(2).join(" ");
const deployCmd = `npx wrangler deploy --config apps/web/wrangler.jsonc --env preview ${extraArgs}`.trim();

const deployResult = spawnSync(deployCmd, {
  stdio: "inherit",
  shell: true,
});

if (deployResult.status !== 0) {
  console.error("\n❌ Wrangler deployment failed.");
  process.exit(deployResult.status || 1);
}

console.log("\n✅ Preview deployment completed successfully!");
