import { Router } from "express";
import {
  type Database,
  HttpError,
  audit,
} from "../../../../../packages/db/src/index.js";
import { z } from "zod";
import { idSchema } from "../../shared/validation.js";
import { requireOwner } from "../auth/authorization.js";
import { roleSchema } from "../../../../../packages/contracts/src/index.js";
import { createInvitation } from "../../../../../packages/db/src/invitations.js";

export function createAdministratorsRouter(db: Database) {
  const router = Router();
  router.get("/invites", async (_req, res) => {
    requireOwner(res.locals.actor);
    res.json({
      invites: (
        await db.query("SELECT * FROM admin_invites ORDER BY created_at DESC")
      ).rows,
      users: (await db.query('SELECT id,name,email,role,disabled FROM "user"'))
        .rows,
    });
  });
  router.post("/invites", async (req, res) => {
    requireOwner(res.locals.actor);
    const input = z
      .strictObject({ email: z.string().email(), role: roleSchema })
      .parse(req.body);
    await db.transaction(async (c) => {
      if (
        (
          await c.query('SELECT id FROM "user" WHERE lower(email)=$1', [
            input.email.toLowerCase(),
          ])
        ).rows.length
      )
        throw new HttpError(409, "This administrator already exists");
      await createInvitation(c, input.email, input.role, res.locals.actor.id);
      await audit(
        c,
        res.locals.actor.id,
        "invite-admin",
        input.email,
        null,
        input,
        res.locals.actor.ipHash,
      );
    });
    res.sendStatus(201);
  });
  router.delete("/invites/:id", async (req, res) => {
    requireOwner(res.locals.actor);
    await db.transaction(async (c) => {
      await c.query("DELETE FROM admin_invites WHERE id=$1", [
        idSchema.parse(req.params.id),
      ]);
      await audit(
        c,
        res.locals.actor.id,
        "revoke-invitation",
        req.params.id,
        null,
        null,
        res.locals.actor.ipHash,
      );
    });
    res.sendStatus(204);
  });
  router.patch("/users/:id", async (req, res) => {
    requireOwner(res.locals.actor);
    const input = z
      .strictObject({ role: roleSchema, disabled: z.boolean() })
      .parse(req.body);
    if (req.params.id === res.locals.actor.id)
      throw new HttpError(
        422,
        "You cannot change your own administrator access",
      );
    await db.transaction(async (c) => {
      await c.query("SELECT id FROM \"user\" WHERE role='owner' FOR UPDATE");
      const before = (
        await c.query(
          'SELECT role,disabled FROM "user" WHERE id=$1 FOR UPDATE',
          [req.params.id],
        )
      ).rows[0];
      if (!before) throw new HttpError(404, "Administrator not found");
      if (
        before.role === "owner" &&
        (input.disabled || input.role !== "owner") &&
        (
          await c.query(
            "SELECT id FROM \"user\" WHERE role='owner' AND disabled=false AND id<>$1",
            [req.params.id],
          )
        ).rows.length === 0
      )
        throw new HttpError(422, "At least one active owner must remain");
      await c.query('UPDATE "user" SET role=$2,disabled=$3 WHERE id=$1', [
        req.params.id,
        input.role,
        input.disabled,
      ]);
      await c.query('DELETE FROM session WHERE "userId"=$1', [req.params.id]);
      await audit(
        c,
        res.locals.actor.id,
        "update-admin",
        req.params.id,
        before,
        input,
        res.locals.actor.ipHash,
      );
    });
    res.sendStatus(204);
  });
  return router;
}
