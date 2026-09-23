import { Router } from "express";
import { type Database } from "../../../../../packages/db/src/index.js";
import { dashboard } from "./dashboard.service.js";

export function createDashboardRouter(db: Database) {
  const router = Router();
  router.get("/dashboard", async (_req, res) =>
    res.json(await dashboard(db, res.locals.actor.role === "owner")),
  );
  return router;
}
