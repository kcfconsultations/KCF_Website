import { Hono } from "hono";
import { type Database } from "../../../../../packages/db/src/index.js";
import { dashboard } from "./dashboard.service.js";
import type { ApiEnv } from "../../http/types.js";

export function createDashboardRouter(db: Database) {
  const router = new Hono<ApiEnv>();
  router.get("/dashboard", async (c) =>
    c.json(await dashboard(db, c.get("actor").role === "owner")),
  );
  return router;
}
