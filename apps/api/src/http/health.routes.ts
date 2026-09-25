import { Hono } from "hono";
import type { Database } from "../../../../packages/db/src/index.js";
import type { ApiEnv } from "./types.js";

export function createHealthRouter(db: Database) {
  const router = new Hono<ApiEnv>();
  router.get("/health/live", (c) => c.json({ status: "ok" }));
  router.get("/health/ready", async (c) => {
    await db.query("SELECT 1");
    return c.json({ status: "ready" });
  });
  return router;
}
