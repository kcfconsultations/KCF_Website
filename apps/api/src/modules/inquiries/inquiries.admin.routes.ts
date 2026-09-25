import { Hono } from "hono";
import {
  type Database,
  HttpError,
  audit,
} from "../../../../../packages/db/src/index.js";
import { z } from "zod";
import { idSchema } from "../../shared/validation.js";
import { requireOwner } from "../auth/authorization.js";
import { csvCell } from "../../shared/csv.js";
import type { ApiEnv } from "../../http/types.js";

export function createAdminInquiryRouter(db: Database) {
  const router = new Hono<ApiEnv>();
  router.get("/inquiries", async (c) => {
    const offset = z.coerce
      .number()
      .int()
      .min(0)
      .parse(c.req.query("offset") || 0);
    return c.json(
      (
        await db.query(
          "SELECT id,name,email,organization,audience,message,status,created_at FROM inquiries ORDER BY created_at DESC LIMIT 100 OFFSET $1",
          [offset],
        )
      ).rows,
    );
  });
  router.get("/inquiries/export", async (c) => {
    const actor = c.get("actor");
    const rows = (
      await db.query(
        "SELECT name,email,organization,audience,message,status,created_at FROM inquiries ORDER BY created_at DESC",
      )
    ).rows;
    await audit(
      db,
      actor.id,
      "export-inquiries",
      "inquiries",
      null,
      { count: rows.length },
      actor.ipHash,
    );
    return c.text(
      [
        "name,email,organization,audience,message,status,created_at",
        ...rows.map((r) => Object.values(r).map(csvCell).join(",")),
      ].join("\r\n"),
      200,
      {
        "Content-Type": "text/csv; charset=UTF-8",
        "Content-Disposition": 'attachment; filename="inquiries.csv"',
      },
    );
  });
  router.patch("/inquiries/:id", async (context) => {
    const actor = context.get("actor");
    const { status } = z
      .strictObject({ status: z.enum(["new", "read", "archived"]) })
      .parse(await context.req.json());
    const id = idSchema.parse(context.req.param("id"));
    const row = await db.transaction(async (c) => {
      const before = (
        await c.query("SELECT status FROM inquiries WHERE id=$1 FOR UPDATE", [
          id,
        ])
      ).rows[0];
      if (!before) throw new HttpError(404, "Inquiry not found");
      await c.query("UPDATE inquiries SET status=$2 WHERE id=$1", [id, status]);
      await audit(
        c,
        actor.id,
        "inquiry-status",
        id,
        before,
        { status },
        actor.ipHash,
      );
      return { id, status };
    });
    return context.json(row);
  });
  router.delete("/inquiries/:id", async (context) => {
    const actor = context.get("actor");
    requireOwner(actor);
    const id = idSchema.parse(context.req.param("id"));
    await db.transaction(async (c) => {
      await c.query("DELETE FROM outbox_jobs WHERE payload->>'inquiryId'=$1", [
        id,
      ]);
      await c.query("DELETE FROM inquiries WHERE id=$1", [id]);
      await audit(
        c,
        actor.id,
        "delete-inquiry",
        id,
        null,
        null,
        actor.ipHash,
      );
    });
    return context.body(null, 204);
  });
  return router;
}
