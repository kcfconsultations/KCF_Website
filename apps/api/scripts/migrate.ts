import "dotenv/config";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const pool = new pg.Pool({
  connectionString:
    process.env.DIRECT_DATABASE_URL ||
    process.env.DATABASE_URL ||
    "postgresql://kcf:local-development-only@localhost:5432/kcf",
  connectionTimeoutMillis: 10000,
});

try {
  await migrate(drizzle(pool), {
    migrationsFolder: fileURLToPath(
      new URL("../db/migrations", import.meta.url),
    ),
  });
  console.log("Database migrations applied");
} finally {
  await pool.end();
}
