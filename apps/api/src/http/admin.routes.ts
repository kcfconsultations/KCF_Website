import { Router } from "express";
import type { Database } from "../../../../packages/db/src/index.js";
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
  const router = Router();
  // Authenticate once before mounting any administrator feature.
  router.use(authenticateAdmin(auth));
  router.get("/me", (_req, res) => res.json(res.locals.actor));
  router.use(createDashboardRouter(db));
  router.use(createAdminContentRouter(db));
  router.use(createMediaRouter(db));
  router.use(createAdminInquiryRouter(db));
  router.use(createAdministratorsRouter(db));
  router.use(createAuditRouter(db));
  router.use(createJobsRouter(db));
  return router;
}
