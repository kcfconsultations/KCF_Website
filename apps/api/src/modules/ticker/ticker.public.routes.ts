import { Hono } from "hono";
import { type Database } from "../../../../../packages/db/src/index.js";
import { createTicker } from "./ticker.service.js";
import type { ApiEnv } from "../../http/types.js";

export function createTickerRouter(db: Database) {
  const router = new Hono<ApiEnv>();
  router.get("/ticker", async (c) => c.json(await ticker()));
  const ticker = createTicker(db);
  return router;
}
