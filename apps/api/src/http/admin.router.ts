import { Hono } from "hono";
import { createAdministratorsRoutes } from "../modules/administrators/administrators.routes.js";
import { createAuditRoutes } from "../modules/audit/audit.routes.js";
import { authenticateAdmin } from "../modules/auth/auth.middleware.js";
import type { AuthAdapter } from "../modules/auth/auth.types.js";
import { createAdminContentRoutes } from "../modules/content/content.routes.js";
import { createAdminSettingsRoutes } from "../modules/settings/settings.routes.js";
import { createDashboardRoutes } from "../modules/dashboard/dashboard.routes.js";
import { createAdminInquiriesRoutes } from "../modules/inquiries/inquiries.routes.js";
import { createJobsRoutes } from "../modules/jobs/jobs.routes.js";
import { createMediaRoutes } from "../modules/media/media.routes.js";
import type { StoreInput } from "../uow.js";
import type { ApiEnv } from "./types.js";

export function createAdminRouter(store: StoreInput, auth: AuthAdapter) {
  const router = new Hono<ApiEnv>();
  // Authenticate once before mounting any administrator feature.
  router.use("*", authenticateAdmin(auth));
  router.get("/me", (c) => c.json(c.get("actor")));
  router.route("/", createDashboardRoutes(store));
  router.route("/", createAdminSettingsRoutes(store));
  router.route("/", createAdminContentRoutes(store));
  router.route("/", createMediaRoutes(store));
  router.route("/", createAdminInquiriesRoutes(store));
  router.route("/", createAdministratorsRoutes(store));
  router.route("/", createAuditRoutes(store));
  router.route("/", createJobsRoutes(store));
  return router;
}
