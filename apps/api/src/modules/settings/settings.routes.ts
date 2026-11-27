import { Hono } from "hono";
import { z } from "zod";
import { publishInput } from "@kcf/contracts";
import type { ApiEnv } from "../../http/types.js";
import { parseUuidParam } from "../../shared/validation.js";
import type { StoreInput } from "../../uow.js";
import {
  changeSettingLifecycle,
  createDraftSetting,
  getSettingsTemplates,
  listAdminSettings,
  publishSetting,
  settingHistory,
  updateDraftSetting,
} from "./settings.service.js";

const lifecycleBodySchema = z.strictObject({
  expectedVersion: z.number().int().positive(),
});

export function createAdminSettingsRoutes(store: StoreInput) {
  const router = new Hono<ApiEnv>();

  router.get("/settings/templates", (c) => c.json(getSettingsTemplates()));

  router.get("/settings", async (c) =>
    c.json(
      await listAdminSettings(
        store,
        c.get("actor"),
        c.req.query("includeDeleted") === "true",
      ),
    ),
  );

  router.post("/settings", async (c) =>
    c.json(
      await createDraftSetting(store, c.get("actor"), await c.req.json()),
      201,
    ),
  );

  router.get("/settings/:id/revisions", async (c) =>
    c.json(await settingHistory(store, c.get("actor"), parseUuidParam(c))),
  );

  router.put("/settings/:id", async (c) =>
    c.json(
      await updateDraftSetting(
        store,
        c.get("actor"),
        parseUuidParam(c),
        await c.req.json(),
      ),
    ),
  );

  for (const action of ["publish", "unpublish", "rollback"] as const) {
    router.post(`/settings/:id/${action}`, async (c) =>
      c.json(
        await publishSetting(
          store,
          c.get("actor"),
          parseUuidParam(c),
          publishInput.parse(await c.req.json()),
          action,
        ),
      ),
    );
  }

  for (const action of ["archive", "unarchive", "restore"] as const) {
    router.post(`/settings/:id/${action}`, async (c) => {
      const { expectedVersion } = lifecycleBodySchema.parse(await c.req.json());
      return c.json(
        await changeSettingLifecycle(
          store,
          c.get("actor"),
          parseUuidParam(c),
          expectedVersion,
          action,
        ),
      );
    });
  }

  router.delete("/settings/:id", async (c) => {
    const { expectedVersion } = lifecycleBodySchema.parse(await c.req.json());
    return c.json(
      await changeSettingLifecycle(
        store,
        c.get("actor"),
        parseUuidParam(c),
        expectedVersion,
        "delete",
      ),
    );
  });

  return router;
}
