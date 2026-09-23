import express from "express";
import cors from "cors";
import helmet from "helmet";
import type { Database } from "../../../packages/db/src/index.js";
import { config } from "./config/env.js";
import { createAdminRouter } from "./http/admin.routes.js";
import { createHealthRouter } from "./http/health.routes.js";
import { createPublicRouter } from "./http/public.routes.js";
import { errorHandler, notFound } from "./http/middleware/error-handler.js";
import { requestContext } from "./http/middleware/request-context.js";
import { verifyTurnstile } from "./integrations/turnstile.js";
import { protectAuth } from "./modules/auth/auth.middleware.js";
import type { AuthAdapter } from "./modules/auth/auth.types.js";

export function createApp(
  db: Database,
  auth: AuthAdapter,
  verify = verifyTurnstile,
) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.TRUST_PROXY_HOPS);
  app.set("etag", "strong");
  app.use(helmet());
  app.use(requestContext);
  app.use(cors({ origin: config.origins, credentials: true }));

  // Better Auth consumes the request stream and must precede JSON parsing.
  app.use("/api/v1/auth", protectAuth(db, verify));
  app.all("/api/v1/auth/*splat", auth.handler);
  app.use(express.json({ limit: "256kb" }));

  app.use(createHealthRouter(db));
  app.use("/api/v1/public", createPublicRouter(db, verify));
  app.use("/api/v1/admin", createAdminRouter(db, auth));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
