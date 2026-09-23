import { Router } from "express";
import type { Database } from "../../../../../packages/db/src/index.js";
import { z } from "zod";
import { requireOwner } from "../auth/authorization.js";

export function createAuditRouter(db: Database) {
  const router = Router();
  router.get("/audit", async (req, res) => {
    requireOwner(res.locals.actor);
    const offset = z.coerce
      .number()
      .int()
      .min(0)
      .parse(req.query.offset || 0);
    res.json(
      (
        await db.query(
          "SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100 OFFSET $1",
          [offset],
        )
      ).rows,
    );
  });
  return router;
}
