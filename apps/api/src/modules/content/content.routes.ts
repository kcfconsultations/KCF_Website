import { Hono } from "hono";
import { z } from "zod";
import { publishInput } from "@kcf/contracts";
import templates from "../../db/seed-content.json" with { type: "json" };
import type { ApiEnv } from "../../http/types.js";
import { parseOffset, parseUuidParam } from "../../shared/validation.js";
import type { StoreInput } from "../../uow.js";
import {
  changeContentLifecycle,
  contentHistory,
  createDraftContent,
  getPublicCasesBundle,
  getPublicPageBySlug,
  getPublicSiteBundle,
  listAdminContent,
  publicEntries,
  publishContent,
  searchPublicMembers,
  updateDraftContent,
} from "./services/content.service.js";

const lifecycleBodySchema = z.strictObject({
  expectedVersion: z.number().int().positive(),
});

export function createPublicContentRoutes(store: StoreInput) {
  const router = new Hono<ApiEnv>();

  router.get("/site", async (c) => c.json(await getPublicSiteBundle(store)));

  router.get("/pages/:slug", async (c) =>
    c.json(await getPublicPageBySlug(store, c.req.param("slug"))),
  );

  router.get("/pillars", async (c) =>
    c.json({ entries: await publicEntries(store, "pillar") }),
  );

  router.get("/cases", async (c) => c.json(await getPublicCasesBundle(store)));

  router.get("/members", async (c) =>
    c.json(
      await searchPublicMembers(store, {
        q: c.req.query("q"),
        type: c.req.query("type"),
        team: c.req.query("team"),
        offset: parseOffset(c),
      }),
    ),
  );

  return router;
}

export function createAdminContentRoutes(store: StoreInput) {
  const router = new Hono<ApiEnv>();

  router.get("/templates", (c) => c.json(templates));

  router.get("/content", async (c) => {
    const scope = c.req.query("scope");
    const types =
      scope === "content"
        ? ["member", "team", "case-study", "simulator-case"]
        : undefined;
    return c.json(
      await listAdminContent(
        store,
        c.get("actor"),
        c.req.query("includeDeleted") === "true",
        types,
      ),
    );
  });

  router.post("/content", async (c) =>
    c.json(
      await createDraftContent(store, c.get("actor"), await c.req.json()),
      201,
    ),
  );

  router.get("/content/:id/revisions", async (c) =>
    c.json(await contentHistory(store, c.get("actor"), parseUuidParam(c))),
  );

  router.put("/content/:id", async (c) =>
    c.json(
      await updateDraftContent(
        store,
        c.get("actor"),
        parseUuidParam(c),
        await c.req.json(),
      ),
    ),
  );

  for (const action of ["publish", "unpublish", "rollback"] as const) {
    router.post(`/content/:id/${action}`, async (c) =>
      c.json(
        await publishContent(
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
    router.post(`/content/:id/${action}`, async (c) => {
      const { expectedVersion } = lifecycleBodySchema.parse(await c.req.json());
      return c.json(
        await changeContentLifecycle(
          store,
          c.get("actor"),
          parseUuidParam(c),
          expectedVersion,
          action,
        ),
      );
    });
  }

  router.delete("/content/:id", async (c) => {
    const { expectedVersion } = lifecycleBodySchema.parse(await c.req.json());
    return c.json(
      await changeContentLifecycle(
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
