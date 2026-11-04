import { Hono } from "hono";
import type { ApiEnv } from "../../http/types.js";
import { parseUuidParam } from "../../shared/validation.js";
import type { StoreInput } from "../../uow.js";
import {
  completeUpload,
  deleteMedia,
  getMediaReferences,
  listMedia,
  signUpload,
  updateMediaMetadata,
} from "./media.service.js";

export function createMediaRoutes(store: StoreInput) {
  const router = new Hono<ApiEnv>();

  router.get("/media", async (c) => c.json(await listMedia(store)));

  router.post("/media/sign", async (c) =>
    c.json(await signUpload(store, c.get("actor"), await c.req.json())),
  );

  router.post("/media/:id/complete", async (c) =>
    c.json(await completeUpload(store, c.get("actor"), parseUuidParam(c))),
  );

  router.get("/media/:id/references", async (c) =>
    c.json(await getMediaReferences(store, parseUuidParam(c))),
  );

  router.patch("/media/:id", async (c) =>
    c.json(
      await updateMediaMetadata(
        store,
        c.get("actor"),
        parseUuidParam(c),
        await c.req.json(),
      ),
    ),
  );

  router.delete("/media/:id", async (c) => {
    await deleteMedia(store, c.get("actor"), parseUuidParam(c));
    return c.body(null, 204);
  });

  return router;
}
