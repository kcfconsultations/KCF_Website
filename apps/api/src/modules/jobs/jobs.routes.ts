import { Hono } from "hono";
import { type Database, audit } from "../../../../../packages/db/src/index.js";
import { idSchema } from "../../shared/validation.js";
import { requireOwner } from "../auth/authorization.js";
import type { ApiEnv } from "../../http/types.js";

export function createJobsRouter(db: Database) {
  const router = new Hono<ApiEnv>();
  router.get("/jobs", async (c) => {
    requireOwner(c.get("actor"));
    return c.json(
      (
        await db.query(
          "SELECT id,type,status,attempts,last_error,created_at FROM outbox_jobs ORDER BY created_at DESC LIMIT 100",
        )
      ).rows,
    );
  });
  router.post("/jobs/:id/retry", async (c) => {
    const actor = c.get("actor");
    const id = idSchema.parse(c.req.param("id"));
    requireOwner(actor);
    await db.query(
      "UPDATE outbox_jobs SET status='pending',attempts=0,available_at=now() WHERE id=$1 AND status='failed'",
      [id],
    );
    await audit(db, actor.id, "retry-job", id);
    return c.body(null, 204);
  });
  return router;
}
