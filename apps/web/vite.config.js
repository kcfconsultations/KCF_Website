import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const generated = fileURLToPath(
  new URL("../../.cache/published-seed.json", import.meta.url),
);

export default defineConfig(() => ({
  envDir: "../..",
  cacheDir: "../../.cache/vite",
  resolve: {
    alias: {
      "@published-content": existsSync(generated)
        ? generated
        : fileURLToPath(
            new URL(
              "./src/features/public-website/content/published-seed.json",
              import.meta.url,
            ),
          ),
    },
  },
  server: {
    allowedHosts: [".trycloudflare.com"],
    proxy: { "/api": process.env.API_PROXY_TARGET || "http://localhost:3001" },
  },
  build: { outDir: "dist", emptyOutDir: true },
  plugins: [react(), tailwindcss()],
}));
