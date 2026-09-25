import { Hono } from "hono";
import {
  type Database,
  HttpError,
  audit,
} from "../../../../../packages/db/src/index.js";
import { z } from "zod";
import { idSchema } from "../../shared/validation.js";
import { signUpload, completeUpload, deleteMedia } from "./media.service.js";
import { mediaReferences } from "../content/content.service.js";
import type { ApiEnv } from "../../http/types.js";

export function createMediaRouter(db: Database) {
  const router = new Hono<ApiEnv>();
  router.get("/media", async (c) =>
    c.json(
      (
        await db.query(
          "SELECT * FROM media_assets WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 500",
        )
      ).rows,
    ),
  );
  router.post("/media/sign", async (c) =>
    c.json(await signUpload(db, c.get("actor"), await c.req.json())),
  );
  router.post("/media/:id/complete", async (c) =>
    c.json(
      await completeUpload(
        db,
        c.get("actor"),
        idSchema.parse(c.req.param("id")),
      ),
    ),
  );
  router.get("/media/:id/references", async (c) => {
    const row = (
      await db.query("SELECT url FROM media_assets WHERE id=$1", [
        idSchema.parse(c.req.param("id")),
      ])
    ).rows[0];
    if (!row) throw new HttpError(404, "Media not found");
    return c.json(row.url ? await mediaReferences(db, row.url) : []);
  });
  router.patch("/media/:id", async (context) => {
    const actor = context.get("actor");
    const id = idSchema.parse(context.req.param("id"));
    const input = z
      .strictObject({
        alt: z.string().trim().min(1).max(500),
        caption: z.string().max(2000),
      })
      .parse(await context.req.json());
    return context.json(
      await db.transaction(async (c) => {
        const before = (
          await c.query(
            "SELECT * FROM media_assets WHERE id=$1 AND deleted_at IS NULL FOR UPDATE",
            [id],
          )
        ).rows[0];
        if (!before) throw new HttpError(404, "Media not found");
        const after = (
          await c.query(
            "UPDATE media_assets SET alt=$2,caption=$3 WHERE id=$1 RETURNING *",
            [id, input.alt, input.caption],
          )
        ).rows[0];
        await audit(
          c,
          actor.id,
          "edit-media",
          id,
          before,
          after,
          actor.ipHash,
        );
        return after;
      }),
    );
  });
  router.delete("/media/:id", async (c) => {
    await deleteMedia(
      db,
      c.get("actor"),
      idSchema.parse(c.req.param("id")),
    );
    return c.body(null, 204);
  });
  return router;
}
