import { isOwnerRole } from "@kcf/contracts";
import { Hono } from "hono";
import type { ApiEnv } from "../../http/types.js";
import type { StoreInput } from "../../uow.js";
import { dashboard } from "./dashboard.service.js";

export function createDashboardRoutes(store: StoreInput) {
  const router = new Hono<ApiEnv>();
  router.get("/dashboard", async (c) =>
    c.json(await dashboard(store, isOwnerRole(c.get("actor").role))),
  );
  return router;
}
