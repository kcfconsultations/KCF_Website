import { Router } from "express";
import type { Database } from "../../../../packages/db/src/index.js";

export function createHealthRouter(db: Database) {
  const router = Router();
  router.get("/health/live", (_req, res) => res.json({ status: "ok" }));
  router.get("/health/ready", async (_req, res) => {
    await db.query("SELECT 1");
    res.json({ status: "ready" });
  });
  return router;
}
