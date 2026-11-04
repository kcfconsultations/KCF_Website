import { Hono } from "hono";
import type { ApiEnv } from "../../http/types.js";
import { requestIp } from "../../http/types.js";
import type { StoreInput } from "../../uow.js";
import { evaluateSimulatorAnswer } from "./simulators.service.js";

export function createSimulatorsRoutes(store: StoreInput) {
  const router = new Hono<ApiEnv>();
  router.post("/simulators/:slug/evaluate", async (c) => {
    c.header("Cache-Control", "no-store");
    return c.json(
      await evaluateSimulatorAnswer(
        store,
        c.req.param("slug"),
        await c.req.json(),
        requestIp(c.req.raw),
      ),
    );
  });
  return router;
}
