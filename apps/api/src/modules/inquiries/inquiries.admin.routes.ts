import { Router } from "express";
import {
  type Database,
  HttpError,
  audit,
} from "../../../../../packages/db/src/index.js";
import { z } from "zod";
import { idSchema } from "../../shared/validation.js";
import { requireOwner } from "../auth/authorization.js";
import { csvCell } from "../../shared/csv.js";

export function createAdminInquiryRouter(db: Database) {
  const router = Router();
  router.get("/inquiries", async (req, res) => {
    const offset = z.coerce
      .number()
      .int()
      .min(0)
      .parse(req.query.offset || 0);
    res.json(
      (
        await db.query(
          "SELECT id,name,email,organization,audience,message,status,created_at FROM inquiries ORDER BY created_at DESC LIMIT 100 OFFSET $1",
          [offset],
        )
      ).rows,
    );
  });
  router.get("/inquiries/export", async (_req, res) => {
    const rows = (
      await db.query(
        "SELECT name,email,organization,audience,message,status,created_at FROM inquiries ORDER BY created_at DESC",
      )
    ).rows;
    await audit(
      db,
      res.locals.actor.id,
      "export-inquiries",
      "inquiries",
      null,
      { count: rows.length },
      res.locals.actor.ipHash,
    );
    res
      .type("text/csv")
      .attachment("inquiries.csv")
      .send(
        [
          "name,email,organization,audience,message,status,created_at",
          ...rows.map((r) => Object.values(r).map(csvCell).join(",")),
        ].join("\r\n"),
      );
  });
  router.patch("/inquiries/:id", async (req, res) => {
    const { status } = z
      .strictObject({ status: z.enum(["new", "read", "archived"]) })
      .parse(req.body);
    const id = idSchema.parse(req.params.id);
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
        res.locals.actor.id,
        "inquiry-status",
        id,
        before,
        { status },
        res.locals.actor.ipHash,
      );
      return { id, status };
    });
    res.json(row);
  });
  router.delete("/inquiries/:id", async (req, res) => {
    requireOwner(res.locals.actor);
    const id = idSchema.parse(req.params.id);
    await db.transaction(async (c) => {
      await c.query("DELETE FROM outbox_jobs WHERE payload->>'inquiryId'=$1", [
        id,
      ]);
      await c.query("DELETE FROM inquiries WHERE id=$1", [id]);
      await audit(
        c,
        res.locals.actor.id,
        "delete-inquiry",
        id,
        null,
        null,
        res.locals.actor.ipHash,
      );
    });
    res.sendStatus(204);
  });
  return router;
}
