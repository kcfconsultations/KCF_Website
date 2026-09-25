import { Hono } from "hono";
import { type Database } from "../../../../../packages/db/src/index.js";
import { z } from "zod";
import { idSchema } from "../../shared/validation.js";
import { requireOwner } from "../auth/authorization.js";
import {
  entryInput,
  draftInput,
  publishInput,
} from "../../../../../packages/contracts/src/index.js";
import {
  saveContent,
  publishContent,
  contentHistory,
  changeContentLifecycle,
} from "./content.service.js";
import { validateSymbols } from "../ticker/ticker.service.js";
import templates from "../../../../../packages/db/src/seed-content.json" with { type: "json" };
import type { ApiEnv } from "../../http/types.js";

export function createAdminContentRouter(db: Database) {
  const router = new Hono<ApiEnv>();
  router.get("/templates", (c) => c.json(templates));
  router.get("/content", async (c) => {
    const includeDeleted = c.req.query("includeDeleted") === "true";
    if (includeDeleted) requireOwner(c.get("actor"));
    return c.json(
      (
        await db.query(
          'SELECT e.*,r.payload,r.ordering AS "order",r.enabled,r.status,r.id AS revision_id FROM content_entries e LEFT JOIN LATERAL (SELECT * FROM content_revisions WHERE entry_id=e.id ORDER BY version DESC LIMIT 1) r ON true WHERE ($1 OR e.deleted_at IS NULL) ORDER BY e.type,r.ordering,e.slug',
          [includeDeleted],
        )
      ).rows,
    );
  });
  router.post("/content", async (c) => {
    const input = entryInput.parse(await c.req.json());
    if (input.type === "ticker-config") validateSymbols(input.payload);
    return c.json(await saveContent(db, c.get("actor"), input), 201);
  });
  router.get("/content/:id/revisions", async (c) =>
    c.json(
      await contentHistory(
        db,
        c.get("actor"),
        idSchema.parse(c.req.param("id")),
      ),
    ),
  );
  router.put("/content/:id", async (c) => {
    const id = idSchema.parse(c.req.param("id"));
    const input = draftInput.parse(await c.req.json());
    const entry = (
      await db.query("SELECT type FROM content_entries WHERE id=$1", [
        id,
      ])
    ).rows[0];
    if (entry?.type === "ticker-config") validateSymbols(input.payload);
    return c.json(await saveContent(db, c.get("actor"), input, id));
  });
  for (const action of ["publish", "unpublish", "rollback"] as const)
    router.post(`/content/:id/${action}`, async (c) =>
      c.json(
        await publishContent(
          db,
          c.get("actor"),
          idSchema.parse(c.req.param("id")),
          publishInput.parse(await c.req.json()),
          action,
        ),
      ),
    );
  const lifecycleInput = z.strictObject({
    expectedVersion: z.number().int().positive(),
  });
  for (const action of ["archive", "unarchive"] as const)
    router.post(`/content/:id/${action}`, async (c) => {
      const { expectedVersion } = lifecycleInput.parse(await c.req.json());
      return c.json(
        await changeContentLifecycle(
          db,
          c.get("actor"),
          idSchema.parse(c.req.param("id")),
          expectedVersion,
          action,
        ),
      );
    });
  router.delete("/content/:id", async (c) => {
    requireOwner(c.get("actor"));
    const { expectedVersion } = lifecycleInput.parse(await c.req.json());
    return c.json(
      await changeContentLifecycle(
        db,
        c.get("actor"),
        idSchema.parse(c.req.param("id")),
        expectedVersion,
        "delete",
      ),
    );
  });
  return router;
}
