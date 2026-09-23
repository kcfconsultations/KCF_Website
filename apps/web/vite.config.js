import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
const generated = fileURLToPath(
  new URL("../../.cache/published-seed.json", import.meta.url),
);
export default defineConfig(() => ({
  envDir: "../..",
  resolve: {
    alias: {
      "@published-content": existsSync(generated)
        ? generated
        : fileURLToPath(
            new URL(
              "./src/features/public-site/content/published-seed.json",
              import.meta.url,
            ),
          ),
    },
  },
  server: {
    proxy: { "/api": process.env.API_PROXY_TARGET || "http://localhost:3001" },
  },
  build: { outDir: "../../dist", emptyOutDir: true },
  plugins: [react(), tailwindcss()],
}));
