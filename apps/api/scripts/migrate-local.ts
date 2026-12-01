import "dotenv/config";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const connectionString =
  process.env.DATABASE_URL ||
  "postgresql://kcf:local-development-only@localhost:5432/kcf";

const parsed = new URL(connectionString);
const allowedHosts = new Set(["localhost", "127.0.0.1", "::1"]);
if (!allowedHosts.has(parsed.hostname)) {
  throw new Error(
    `Refusing to run local migration against non-local host "${parsed.hostname}". Set DATABASE_URL to localhost.`,
  );
}

const pool = new pg.Pool({
  connectionString,
  connectionTimeoutMillis: 10000,
});

try {
  await migrate(drizzle(pool), {
    migrationsFolder: fileURLToPath(
      new URL("../db/migrations", import.meta.url),
    ),
  });
  console.log(`Local database migrations applied to ${parsed.hostname}${parsed.pathname}`);
} finally {
  await pool.end();
}
