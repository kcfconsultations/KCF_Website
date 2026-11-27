import { Hono } from "hono";
import { MAX_JSON_BODY_BYTES } from "../../http/middleware.js";
import type { ApiEnv } from "../../http/types.js";
import type { VerifyChallenge } from "../../integrations/turnstile.js";
import { payloadTooLarge } from "../../shared/errors.js";
import type { StoreInput } from "../../uow.js";
import { protectAuth } from "./auth.middleware.js";
import type { AuthAdapter } from "./auth.types.js";

export function createAuthRoutes(
  store: StoreInput,
  auth: AuthAdapter,
  verify: VerifyChallenge,
) {
  const router = new Hono<ApiEnv>();
  // Better Auth consumes the original Web Request stream directly, so enforce
  // body size from content-length without reading req.body ahead of time.
  router.use("/api/v1/auth/*", protectAuth(store, verify));
  router.all("/api/v1/auth/*", async (c) => {
    if (Number(c.req.header("content-length") || 0) > MAX_JSON_BODY_BYTES) {
      throw payloadTooLarge("Authentication request is too large");
    }
    return auth.handler(c.req.raw);
  });
  return router;
}
