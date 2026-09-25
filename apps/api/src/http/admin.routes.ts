import { Hono } from "hono";
import type { Database } from "../../../../packages/db/src/index.js";
import type { ApiEnv } from "./types.js";
import type { AuthAdapter } from "../modules/auth/auth.types.js";
import { authenticateAdmin } from "../modules/auth/auth.middleware.js";
import { createAdministratorsRouter } from "../modules/administrators/administrators.routes.js";
import { createAuditRouter } from "../modules/audit/audit.routes.js";
import { createAdminContentRouter } from "../modules/content/content.admin.routes.js";
import { createDashboardRouter } from "../modules/dashboard/dashboard.routes.js";
import { createAdminInquiryRouter } from "../modules/inquiries/inquiries.admin.routes.js";
import { createJobsRouter } from "../modules/jobs/jobs.routes.js";
import { createMediaRouter } from "../modules/media/media.admin.routes.js";

export function createAdminRouter(db: Database, auth: AuthAdapter) {
  const router = new Hono<ApiEnv>();
  // Authenticate once before mounting any administrator feature.
  router.use("*", authenticateAdmin(auth));
  router.get("/me", (c) => c.json(c.get("actor")));
  router.route("/", createDashboardRouter(db));
  router.route("/", createAdminContentRouter(db));
  router.route("/", createMediaRouter(db));
  router.route("/", createAdminInquiryRouter(db));
  router.route("/", createAdministratorsRouter(db));
  router.route("/", createAuditRouter(db));
  router.route("/", createJobsRouter(db));
  return router;
}
