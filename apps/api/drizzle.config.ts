import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "drizzle-kit";

const apiDir = path.dirname(fileURLToPath(import.meta.url));
const fromCwd = (subpath: string) =>
  (path.relative(process.cwd(), path.join(apiDir, subpath)) || ".").replaceAll("\\", "/");

export default defineConfig({
  dialect: "postgresql",
  schema: fromCwd("src/db/schema.ts"),
  out: fromCwd("db/migrations"),
  dbCredentials: {
    url:
      process.env.DIRECT_DATABASE_URL ||
      process.env.DATABASE_URL ||
      "postgresql://kcf:local-development-only@localhost:5432/kcf",
  },
});
