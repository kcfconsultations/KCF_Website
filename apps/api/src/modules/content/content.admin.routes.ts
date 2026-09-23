import { Router } from "express";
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

export function createAdminContentRouter(db: Database) {
  const router = Router();
  router.get("/templates", (_req, res) => res.json(templates));
  router.get("/content", async (req, res) => {
    const includeDeleted = req.query.includeDeleted === "true";
    if (includeDeleted) requireOwner(res.locals.actor);
    res.json(
      (
        await db.query(
          'SELECT e.*,r.payload,r.ordering AS "order",r.enabled,r.status,r.id AS revision_id FROM content_entries e LEFT JOIN LATERAL (SELECT * FROM content_revisions WHERE entry_id=e.id ORDER BY version DESC LIMIT 1) r ON true WHERE ($1 OR e.deleted_at IS NULL) ORDER BY e.type,r.ordering,e.slug',
          [includeDeleted],
        )
      ).rows,
    );
  });
  router.post("/content", async (req, res) => {
    const input = entryInput.parse(req.body);
    if (input.type === "ticker-config") validateSymbols(input.payload);
    res.status(201).json(await saveContent(db, res.locals.actor, input));
  });
  router.get("/content/:id/revisions", async (req, res) =>
    res.json(
      await contentHistory(db, res.locals.actor, idSchema.parse(req.params.id)),
    ),
  );
  router.put("/content/:id", async (req, res) => {
    const input = draftInput.parse(req.body);
    const entry = (
      await db.query("SELECT type FROM content_entries WHERE id=$1", [
        idSchema.parse(req.params.id),
      ])
    ).rows[0];
    if (entry?.type === "ticker-config") validateSymbols(input.payload);
    res.json(await saveContent(db, res.locals.actor, input, req.params.id));
  });
  for (const action of ["publish", "unpublish", "rollback"] as const)
    router.post(`/content/:id/${action}`, async (req, res) =>
      res.json(
        await publishContent(
          db,
          res.locals.actor,
          idSchema.parse(req.params.id),
          publishInput.parse(req.body),
          action,
        ),
      ),
    );
  const lifecycleInput = z.strictObject({
    expectedVersion: z.number().int().positive(),
  });
  for (const action of ["archive", "unarchive"] as const)
    router.post(`/content/:id/${action}`, async (req, res) => {
      const { expectedVersion } = lifecycleInput.parse(req.body);
      res.json(
        await changeContentLifecycle(
          db,
          res.locals.actor,
          idSchema.parse(req.params.id),
          expectedVersion,
          action,
        ),
      );
    });
  router.delete("/content/:id", async (req, res) => {
    requireOwner(res.locals.actor);
    const { expectedVersion } = lifecycleInput.parse(req.body);
    res.json(
      await changeContentLifecycle(
        db,
        res.locals.actor,
        idSchema.parse(req.params.id),
        expectedVersion,
        "delete",
      ),
    );
  });
  return router;
}
