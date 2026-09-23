import { Router } from "express";
import {
  type Database,
  HttpError,
  audit,
} from "../../../../../packages/db/src/index.js";
import { z } from "zod";
import { idSchema } from "../../shared/validation.js";
import { signUpload, completeUpload, deleteMedia } from "./media.service.js";
import { mediaReferences } from "../content/content.service.js";

export function createMediaRouter(db: Database) {
  const router = Router();
  router.get("/media", async (_req, res) =>
    res.json(
      (
        await db.query(
          "SELECT * FROM media_assets WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 500",
        )
      ).rows,
    ),
  );
  router.post("/media/sign", async (req, res) =>
    res.json(await signUpload(db, res.locals.actor, req.body)),
  );
  router.post("/media/:id/complete", async (req, res) =>
    res.json(
      await completeUpload(db, res.locals.actor, idSchema.parse(req.params.id)),
    ),
  );
  router.get("/media/:id/references", async (req, res) => {
    const row = (
      await db.query("SELECT url FROM media_assets WHERE id=$1", [
        idSchema.parse(req.params.id),
      ])
    ).rows[0];
    if (!row) throw new HttpError(404, "Media not found");
    res.json(row.url ? await mediaReferences(db, row.url) : []);
  });
  router.patch("/media/:id", async (req, res) => {
    const input = z
      .strictObject({
        alt: z.string().trim().min(1).max(500),
        caption: z.string().max(2000),
      })
      .parse(req.body);
    res.json(
      await db.transaction(async (c) => {
        const before = (
          await c.query(
            "SELECT * FROM media_assets WHERE id=$1 AND deleted_at IS NULL FOR UPDATE",
            [idSchema.parse(req.params.id)],
          )
        ).rows[0];
        if (!before) throw new HttpError(404, "Media not found");
        const after = (
          await c.query(
            "UPDATE media_assets SET alt=$2,caption=$3 WHERE id=$1 RETURNING *",
            [req.params.id, input.alt, input.caption],
          )
        ).rows[0];
        await audit(
          c,
          res.locals.actor.id,
          "edit-media",
          req.params.id,
          before,
          after,
          res.locals.actor.ipHash,
        );
        return after;
      }),
    );
  });
  router.delete("/media/:id", async (req, res) => {
    await deleteMedia(db, res.locals.actor, idSchema.parse(req.params.id));
    res.sendStatus(204);
  });
  return router;
}
