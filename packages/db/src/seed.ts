import "dotenv/config";
import records from "./seed-content.json" with { type: "json" };
import { createDatabase, type Database } from "./index.js";
import { validateContent } from "../../contracts/src/index.js";
export async function seedDatabase(db: Database) {
  await db.transaction(async (c) => {
    for (const entry of records) {
      const payload = validateContent(entry.type as any, entry.payload);
      const r = await c.query(
        "INSERT INTO content_entries(type,slug) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING id",
        [entry.type, entry.slug],
      );
      if (r.rows[0])
        await c.query(
          "INSERT INTO content_revisions(entry_id,version,payload,ordering,enabled,status,author,publisher,actor,action,published_at) VALUES($1,1,$2,$3,$4,'published','seed','seed','seed','publish',now())",
          [r.rows[0].id, JSON.stringify(payload), entry.order, entry.enabled],
        );
    }
  });
}
if (process.argv[1]?.endsWith("seed.ts")) {
  const db = createDatabase(
    process.env.DATABASE_URL ||
      "postgresql://kcf:local-development-only@localhost:5432/kcf",
  );
  try {
    await seedDatabase(db);
    console.log("Seed complete; existing content preserved");
  } finally {
    await db.close();
  }
}
