import { Hono } from "hono";
import type { Database } from "../../../../packages/db/src/index.js";
import type { ApiEnv } from "./types.js";
import type { VerifyChallenge } from "../integrations/turnstile.js";
import { createPublicContentRouter } from "../modules/content/content.public.routes.js";
import { createPublicInquiryRouter } from "../modules/inquiries/inquiries.public.routes.js";
import { createSimulatorRouter } from "../modules/simulators/simulators.public.routes.js";
import { createTickerRouter } from "../modules/ticker/ticker.public.routes.js";

export function createPublicRouter(db: Database, verify: VerifyChallenge) {
  const router = new Hono<ApiEnv>();
  router.use("*", async (c, next) => {
    await next();
    if (["GET", "HEAD"].includes(c.req.method) && c.res.status < 400)
      c.header(
        "Cache-Control",
        "public, max-age=0, s-maxage=30, stale-while-revalidate=30",
      );
  });
  router.route("/", createPublicContentRouter(db));
  router.route("/", createTickerRouter(db));
  router.route("/", createSimulatorRouter(db));
  router.route("/", createPublicInquiryRouter(db, verify));
  return router;
}
