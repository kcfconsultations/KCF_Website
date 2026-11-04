import { Hono } from "hono";
import type { ApiEnv } from "../../http/types.js";
import { parseOffset } from "../../shared/validation.js";
import type { StoreInput } from "../../uow.js";
import { listAuditLogs } from "./audit.service.js";

export function createAuditRoutes(store: StoreInput) {
  const router = new Hono<ApiEnv>();
  router.get("/audit", async (c) =>
    c.json(await listAuditLogs(store, c.get("actor"), parseOffset(c))),
  );
  return router;
}
