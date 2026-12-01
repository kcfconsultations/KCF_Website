import { Hono } from "hono";
import type { VerifyChallenge } from "../integrations/turnstile.js";
import { createPublicContentRoutes } from "../modules/content/content.routes.js";
import { createPublicEventsRoutes } from "../modules/events/events.routes.js";
import { createPublicInquiriesRoutes } from "../modules/inquiries/inquiries.routes.js";
import { createTickerRoutes } from "../modules/ticker/ticker.routes.js";
import type { StoreInput } from "../uow.js";
import { publicCachePolicy } from "./middleware.js";
import type { ApiEnv } from "./types.js";

export function createPublicRouter(store: StoreInput, verify: VerifyChallenge) {
  const router = new Hono<ApiEnv>();
  router.use("*", publicCachePolicy);
  router.route("/", createPublicContentRoutes(store));
  router.route("/", createTickerRoutes(store));
  router.route("/", createPublicInquiriesRoutes(store, verify));
  router.route("/", createPublicEventsRoutes(store, verify));
  return router;
}
