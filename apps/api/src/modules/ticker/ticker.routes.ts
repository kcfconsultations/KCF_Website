import { Hono } from "hono";
import type { ApiEnv } from "../../http/types.js";
import type { StoreInput } from "../../uow.js";
import { createTicker } from "./ticker.service.js";

export function createTickerRoutes(store: StoreInput) {
  const router = new Hono<ApiEnv>();
  const ticker = createTicker(store);
  router.get("/ticker", async (c) => c.json(await ticker()));
  return router;
}
