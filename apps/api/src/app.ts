import { Hono } from "hono";
import { etag } from "hono/etag";
import { secureHeaders } from "hono/secure-headers";
import { createAdminRouter } from "./http/admin.router.js";
import {
  corsPolicy,
  errorHandler,
  jsonBodyLimit,
  notFoundHandler,
  requestMetaAndOriginGuard,
} from "./http/middleware.js";
import { createPublicRouter } from "./http/public.router.js";
import type { ApiEnv } from "./http/types.js";
import {
  verifyTurnstile,
  type VerifyChallenge,
} from "./integrations/turnstile.js";
import { createAuthRoutes } from "./modules/auth/auth.routes.js";
import type { AuthAdapter } from "./modules/auth/auth.types.js";
import { createHealthRoutes } from "./modules/health/health.routes.js";
import { createEventAuthRoutes } from "./modules/events/event-auth.routes.js";
import {
  createApplicantEventsRoutes,
  createStaffEventsRoutes,
} from "./modules/events/events.routes.js";
import { createTasksRoutes } from "./modules/tasks/tasks.routes.js";
import { resolveUnitOfWork, type StoreInput } from "./uow.js";

export function createHonoApp(
  store: StoreInput,
  auth: AuthAdapter,
  verify: VerifyChallenge = verifyTurnstile,
) {
  const uow = resolveUnitOfWork(store);
  const app = new Hono<ApiEnv>();

  app.use("*", secureHeaders());
  app.use("*", requestMetaAndOriginGuard);
  app.use("*", corsPolicy());

  app.use("/api/v1/public/*", etag());
  app.use("/api/v1/public/*", jsonBodyLimit());
  app.use("/api/v1/admin/*", jsonBodyLimit());
  app.use("/api/v1/tasks/*", jsonBodyLimit());
  app.use("/api/v1/events/*", jsonBodyLimit());
  app.use("/api/v1/event-auth/*", jsonBodyLimit());
  app.use("/api/v1/event-applicant/*", jsonBodyLimit());

  app.route("/", createAuthRoutes(uow, auth, verify));
  app.route("/", createHealthRoutes(uow));
  app.route("/api/v1/public", createPublicRouter(uow, verify));
  app.route("/api/v1/event-auth", createEventAuthRoutes(uow, verify));
  app.route(
    "/api/v1/event-applicant",
    createApplicantEventsRoutes(uow, verify),
  );
  app.route("/api/v1/admin", createAdminRouter(uow, auth));
  app.route("/api/v1/tasks", createTasksRoutes(uow, auth));
  app.route("/api/v1/events", createStaffEventsRoutes(uow, auth));

  app.notFound(notFoundHandler);
  app.onError(errorHandler);
  return app;
}
