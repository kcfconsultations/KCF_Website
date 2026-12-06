import { Hono } from "hono";
import { csvAttachment, xlsxAttachment } from "../../http/responses.js";
import type { ApiEnv } from "../../http/types.js";
import { requestIp } from "../../http/types.js";
import type { VerifyChallenge } from "../../integrations/turnstile.js";
import { parseUuidParam } from "../../shared/validation.js";
import type { StoreInput } from "../../uow.js";
import { authenticateMember } from "../auth/auth.middleware.js";
import type { AuthAdapter } from "../auth/auth.types.js";
import {
  checkInRegistration,
  createWalkInRegistration,
  deleteStaffRegistration,
  exportEventCsv,
  exportEventWorkbook,
  getApplicantEventState,
  getPublicEventConfig,
  getStaffRegistrationDetail,
  listAdminEventFeedback,
  listLeadsNominations,
  listProctorQueue,
  listStaffRegistrations,
  lookupRegistrationByCode,
  sendMassNominationInvites,
  submitApplicantFeedback,
  submitApplicantRegistration,
  submitProctorEvaluation,
  toggleNomination,
} from "./events.service.js";
import { resolveApplicantFromRequest } from "./event-auth.service.js";

function parseRegistrationFilters(c: any) {
  return {
    domain: c.req.query("domain") || undefined,
    yearOfStudy: c.req.query("year") || c.req.query("yearOfStudy") || undefined,
    status: c.req.query("status") || undefined,
    q: c.req.query("q") || undefined,
  };
}

export function createPublicEventsRoutes(store: StoreInput) {
  const router = new Hono<ApiEnv>();

  router.get("/events/:slug/config", async (c) => {
    c.header("Cache-Control", "no-store");
    return c.json(await getPublicEventConfig(store, c.req.param("slug")));
  });

  return router;
}

export function createApplicantEventsRoutes(
  store: StoreInput,
  verify: VerifyChallenge,
) {
  const router = new Hono<ApiEnv>();

  router.use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  });

  router.get("/:slug/me", async (c) => {
    const applicant = await resolveApplicantFromRequest(store, c.req.raw);
    return c.json(
      await getApplicantEventState(store, c.req.param("slug"), applicant),
    );
  });

  router.post("/:slug/register", async (c) => {
    const applicant = await resolveApplicantFromRequest(store, c.req.raw);
    const result = await submitApplicantRegistration(
      store,
      c.req.param("slug"),
      applicant,
      await c.req.json(),
      requestIp(c.req.raw),
      verify,
    );
    return c.json(result, 201);
  });

  router.post("/:slug/feedback", async (c) => {
    const applicant = await resolveApplicantFromRequest(store, c.req.raw);
    const result = await submitApplicantFeedback(
      store,
      c.req.param("slug"),
      applicant,
      await c.req.json(),
    );
    return c.json(result);
  });

  return router;
}

export function createStaffEventsRoutes(store: StoreInput, auth: AuthAdapter) {
  const router = new Hono<ApiEnv>();
  router.use("*", authenticateMember(auth));
  router.use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  });

  router.get("/me", (c) => c.json(c.get("actor")));

  // Step 1: Registrations, Attendance, QR Lookup, Live Walk-In & CSV Exports
  router.get("/:slug/registrations", async (c) =>
    c.json(
      await listStaffRegistrations(
        store,
        c.req.param("slug"),
        parseRegistrationFilters(c),
      ),
    ),
  );

  router.get("/:slug/registrations/:id", async (c) =>
    c.json(await getStaffRegistrationDetail(store, parseUuidParam(c))),
  );

  router.delete("/:slug/registrations/:id", async (c) =>
    c.json(
      await deleteStaffRegistration(
        store,
        c.get("actor"),
        c.req.param("slug"),
        parseUuidParam(c),
      ),
    ),
  );

  router.get("/:slug/lookup", async (c) =>
    c.json(
      await lookupRegistrationByCode(
        store,
        c.req.param("slug"),
        c.req.query("code") || "",
      ),
    ),
  );

  router.post("/:slug/registrations/:id/check-in", async (c) =>
    c.json(
      await checkInRegistration(store, c.get("actor"), parseUuidParam(c)),
    ),
  );

  router.post("/:slug/registrations/walk-in", async (c) => {
    const created = await createWalkInRegistration(
      store,
      c.get("actor"),
      c.req.param("slug"),
      await c.req.json(),
    );
    return c.json(created, 201);
  });

  // Step 2: Proctor Terminal
  router.get("/:slug/evaluations/queue", async (c) =>
    c.json(
      await listProctorQueue(store, c.req.param("slug"), {
        ...parseRegistrationFilters(c),
        includeEvaluated: c.req.query("includeEvaluated") === "true",
      }),
    ),
  );

  router.post("/:slug/registrations/:id/evaluations", async (c) => {
    const result = await submitProctorEvaluation(
      store,
      c.get("actor"),
      parseUuidParam(c),
      await c.req.json(),
    );
    return c.json(result, 201);
  });

  // Step 3: Leads Nominations, CSV Import & Mass Invite
  router.get("/:slug/nominations", async (c) =>
    c.json(
      await listLeadsNominations(
        store,
        c.get("actor"),
        c.req.param("slug"),
        parseRegistrationFilters(c),
      ),
    ),
  );

  router.patch("/:slug/registrations/:id/nomination", async (c) =>
    c.json(
      await toggleNomination(
        store,
        c.get("actor"),
        parseUuidParam(c),
        await c.req.json(),
      ),
    ),
  );

  router.post("/:slug/nominations/mass-invite", async (c) =>
    c.json(
      await sendMassNominationInvites(
        store,
        c.get("actor"),
        c.req.param("slug"),
        await c.req.json(),
      ),
    ),
  );

  // Admin-only Website Experience Feedback
  router.get("/:slug/feedback", async (c) =>
    c.json(
      await listAdminEventFeedback(
        store,
        c.get("actor"),
        c.req.param("slug"),
      ),
    ),
  );

  // Stage CSV & 2-Sheet XLSX Exports
  for (const stage of [
    "registrations",
    "attendance",
    "evaluations",
    "nominations",
  ] as const) {
    router.get(`/:slug/export/${stage}.csv`, async (c) => {
      const slug = c.req.param("slug");
      const csv = await exportEventCsv(
        store,
        c.get("actor"),
        slug,
        stage,
        parseRegistrationFilters(c),
      );
      return csvAttachment(c, `${slug}-${stage}.csv`, csv);
    });

    router.get(`/:slug/export/${stage}.xlsx`, async (c) => {
      const slug = c.req.param("slug");
      const bytes = await exportEventWorkbook(
        store,
        c.get("actor"),
        slug,
        stage,
        parseRegistrationFilters(c),
      );
      return xlsxAttachment(c, `${slug}-${stage}.xlsx`, bytes);
    });
  }

  return router;
}
