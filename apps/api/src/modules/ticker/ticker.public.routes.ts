import { Router } from "express";
import { type Database } from "../../../../../packages/db/src/index.js";
import { createTicker } from "./ticker.service.js";

export function createTickerRouter(db: Database) {
  const router = Router();
  router.get("/ticker", async (_req, res) => res.json(await ticker()));
  const ticker = createTicker(db);
  return router;
}
