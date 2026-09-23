import { Router } from "express";
import type { Database } from "../../../../packages/db/src/index.js";
import type { VerifyChallenge } from "../integrations/turnstile.js";
import { createPublicContentRouter } from "../modules/content/content.public.routes.js";
import { createPublicInquiryRouter } from "../modules/inquiries/inquiries.public.routes.js";
import { createSimulatorRouter } from "../modules/simulators/simulators.public.routes.js";
import { createTickerRouter } from "../modules/ticker/ticker.public.routes.js";

export function createPublicRouter(db: Database, verify: VerifyChallenge) {
  const router = Router();
  router.use((_req, res, next) => {
    res.set(
      "Cache-Control",
      "public, max-age=0, s-maxage=30, stale-while-revalidate=30",
    );
    next();
  });
  router.use(createPublicContentRouter(db));
  router.use(createTickerRouter(db));
  router.use(createSimulatorRouter(db));
  router.use(createPublicInquiryRouter(db, verify));
  return router;
}
