import { Router } from "express";
import { type Database, audit } from "../../../../../packages/db/src/index.js";
import { idSchema } from "../../shared/validation.js";
import { requireOwner } from "../auth/authorization.js";

export function createJobsRouter(db: Database) {
  const router = Router();
  router.get("/jobs", async (_req, res) => {
    requireOwner(res.locals.actor);
    res.json(
      (
        await db.query(
          "SELECT id,type,status,attempts,last_error,created_at FROM outbox_jobs ORDER BY created_at DESC LIMIT 100",
        )
      ).rows,
    );
  });
  router.post("/jobs/:id/retry", async (req, res) => {
    requireOwner(res.locals.actor);
    await db.query(
      "UPDATE outbox_jobs SET status='pending',attempts=0,available_at=now() WHERE id=$1 AND status='failed'",
      [idSchema.parse(req.params.id)],
    );
    await audit(db, res.locals.actor.id, "retry-job", req.params.id);
    res.sendStatus(204);
  });
  return router;
}
