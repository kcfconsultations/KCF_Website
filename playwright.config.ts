import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  fullyParallel: false,
  timeout: 45000,
  use: {
    baseURL: "http://127.0.0.1:5175",
    headless: true,
    channel: "chrome",
    trace: "retain-on-failure",
  },
  webServer: {
    command:
      "npm run dev -w @kcf/web -- --host 127.0.0.1 --port 5175 --strictPort",
    url: "http://127.0.0.1:5175",
    reuseExistingServer: false,
    env: {
      API_PROXY_TARGET: "http://127.0.0.1:3011",
      VITE_API_BASE_URL: "/",
      VITE_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
    },
  },
});
