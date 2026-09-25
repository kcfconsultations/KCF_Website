import { Hono } from "hono";
import type { Database } from "../../../../../packages/db/src/index.js";
import { z } from "zod";
import { requireOwner } from "../auth/authorization.js";
import type { ApiEnv } from "../../http/types.js";

export function createAuditRouter(db: Database) {
  const router = new Hono<ApiEnv>();
  router.get("/audit", async (c) => {
    requireOwner(c.get("actor"));
    const offset = z.coerce
      .number()
      .int()
      .min(0)
      .parse(c.req.query("offset") || 0);
    return c.json(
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
