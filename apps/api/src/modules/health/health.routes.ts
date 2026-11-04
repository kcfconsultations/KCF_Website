import { Hono } from "hono";
import type { ApiEnv } from "../../http/types.js";
import type { StoreInput } from "../../uow.js";
import { getLiveness, getReadiness, getRelease } from "./health.service.js";

export function createHealthRoutes(store: StoreInput) {
  const router = new Hono<ApiEnv>();
  router.get("/health/live", (c) => c.json(getLiveness()));
  router.get("/health/release", (c) => c.json(getRelease()));
  router.get("/health/ready", async (c) => c.json(await getReadiness(store)));
  return router;
}
