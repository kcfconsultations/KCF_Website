import { Hono } from "hono";
import type { ApiEnv } from "../../http/types.js";
import { parseUuidParam } from "../../shared/validation.js";
import type { StoreInput } from "../../uow.js";
import { listJobs, retryJob } from "./jobs.service.js";

export function createJobsRoutes(store: StoreInput) {
  const router = new Hono<ApiEnv>();

  router.get("/jobs", async (c) =>
    c.json(await listJobs(store, c.get("actor"))),
  );

  router.post("/jobs/:id/retry", async (c) => {
    await retryJob(store, c.get("actor"), parseUuidParam(c));
    return c.body(null, 204);
  });

  return router;
}
