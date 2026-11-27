import { Hono } from "hono";
import type { ApiEnv } from "../../http/types.js";
import { parseUuidParam, userIdSchema } from "../../shared/validation.js";
import type { StoreInput } from "../../uow.js";
import {
  bulkInviteAdministrators,
  inviteAdministrator,
  listAdministratorsAndInvites,
  revokeAdministratorInvite,
  updateAdministratorAccess,
} from "./administrators.service.js";

export function createAdministratorsRoutes(store: StoreInput) {
  const router = new Hono<ApiEnv>();

  router.get("/invites", async (c) =>
    c.json(await listAdministratorsAndInvites(store, c.get("actor"))),
  );

  router.post("/invites", async (c) => {
    await inviteAdministrator(store, c.get("actor"), await c.req.json());
    return c.body(null, 201);
  });

  router.post("/invites/bulk", async (c) =>
    c.json(
      await bulkInviteAdministrators(store, c.get("actor"), await c.req.json()),
      201,
    ),
  );

  router.delete("/invites/:id", async (c) => {
    await revokeAdministratorInvite(store, c.get("actor"), parseUuidParam(c));
    return c.body(null, 204);
  });

  router.patch("/users/:id", async (c) => {
    const userId = userIdSchema.parse(c.req.param("id"));
    await updateAdministratorAccess(
      store,
      c.get("actor"),
      userId,
      await c.req.json(),
    );
    return c.body(null, 204);
  });

  return router;
}
