import { Hono } from "hono";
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
import type { ApiEnv } from "../../http/types.js";

export function createAdministratorsRouter(db: Database) {
  const router = new Hono<ApiEnv>();
  router.get("/invites", async (context) => {
    requireOwner(context.get("actor"));
    return context.json({
      invites: (
        await db.query("SELECT * FROM admin_invites ORDER BY created_at DESC")
      ).rows,
      users: (await db.query('SELECT id,name,email,role,disabled FROM "user"'))
        .rows,
    });
  });
  router.post("/invites", async (context) => {
    const actor = context.get("actor");
    requireOwner(actor);
    const input = z
      .strictObject({ email: z.string().email(), role: roleSchema })
      .parse(await context.req.json());
    await db.transaction(async (c) => {
      if (
        (
          await c.query('SELECT id FROM "user" WHERE lower(email)=$1', [
            input.email.toLowerCase(),
          ])
        ).rows.length
      )
        throw new HttpError(409, "This administrator already exists");
      await createInvitation(c, input.email, input.role, actor.id);
      await audit(
        c,
        actor.id,
        "invite-admin",
        input.email,
        null,
        input,
        actor.ipHash,
      );
    });
    return context.body(null, 201);
  });
  router.delete("/invites/:id", async (context) => {
    const actor = context.get("actor");
    const id = idSchema.parse(context.req.param("id"));
    requireOwner(actor);
    await db.transaction(async (c) => {
      await c.query("DELETE FROM admin_invites WHERE id=$1", [id]);
      await audit(
        c,
        actor.id,
        "revoke-invitation",
        id,
        null,
        null,
        actor.ipHash,
      );
    });
    return context.body(null, 204);
  });
  router.patch("/users/:id", async (context) => {
    const actor = context.get("actor");
    const id = context.req.param("id");
    requireOwner(actor);
    const input = z
      .strictObject({ role: roleSchema, disabled: z.boolean() })
      .parse(await context.req.json());
    if (id === actor.id)
      throw new HttpError(
        422,
        "You cannot change your own administrator access",
      );
    await db.transaction(async (c) => {
      await c.query("SELECT id FROM \"user\" WHERE role='owner' FOR UPDATE");
      const before = (
        await c.query(
          'SELECT role,disabled FROM "user" WHERE id=$1 FOR UPDATE',
          [id],
        )
      ).rows[0];
      if (!before) throw new HttpError(404, "Administrator not found");
      if (
        before.role === "owner" &&
        (input.disabled || input.role !== "owner") &&
        (
          await c.query(
            "SELECT id FROM \"user\" WHERE role='owner' AND disabled=false AND id<>$1",
            [id],
          )
        ).rows.length === 0
      )
        throw new HttpError(422, "At least one active owner must remain");
      await c.query('UPDATE "user" SET role=$2,disabled=$3 WHERE id=$1', [
        id,
        input.role,
        input.disabled,
      ]);
      await c.query('DELETE FROM session WHERE "userId"=$1', [id]);
      await audit(
        c,
        actor.id,
        "update-admin",
        id,
        before,
        input,
        actor.ipHash,
      );
    });
    return context.body(null, 204);
  });
  return router;
}
