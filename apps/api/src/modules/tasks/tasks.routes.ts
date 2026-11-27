import { Hono } from "hono";
import { z } from "zod";
import { csvAttachment } from "../../http/responses.js";
import type { ApiEnv } from "../../http/types.js";
import { parseUuidParam, userIdSchema } from "../../shared/validation.js";
import type { StoreInput } from "../../uow.js";
import { authenticateMember } from "../auth/auth.middleware.js";
import type { AuthAdapter } from "../auth/auth.types.js";
import {
  exportMonthlyReportCsv,
  getMemberMonthlyDetail,
  getMonthlyPerformanceReport,
} from "./services/tasks.reports.service.js";
import {
  adjustMemberPoints,
  createTask,
  evaluateAssignment,
  getManagedTaskDetail,
  getMyPointHistory,
  getMyWorkspaceSummary,
  listActiveAssignees,
  listManagedTasks,
  listMyAssignments,
  listPendingEvaluations,
  submitAssignment,
  updateTask,
} from "./services/tasks.service.js";

const filterQuerySchema = z
  .enum(["all", "action", "waiting", "completed"])
  .default("all");

export function createTasksRoutes(store: StoreInput, auth: AuthAdapter) {
  const router = new Hono<ApiEnv>();
  router.use("*", authenticateMember(auth));

  router.get("/me", async (c) =>
    c.json(await getMyWorkspaceSummary(store, c.get("actor"))),
  );

  router.get("/me/points-history", async (c) =>
    c.json(await getMyPointHistory(store, c.get("actor").id)),
  );

  router.get("/my-assignments", async (c) => {
    const filter = filterQuerySchema.parse(c.req.query("filter") || "all");
    return c.json(await listMyAssignments(store, c.get("actor").id, filter));
  });

  router.post("/my-assignments/:id/submit", async (c) =>
    c.json(
      await submitAssignment(
        store,
        c.get("actor"),
        parseUuidParam(c),
        await c.req.json(),
      ),
    ),
  );

  router.get("/assignees", async (c) =>
    c.json(await listActiveAssignees(store, c.get("actor"))),
  );

  router.get("/managed", async (c) =>
    c.json(
      await listManagedTasks(
        store,
        c.get("actor"),
        c.req.query("archived") === "true",
      ),
    ),
  );

  router.get("/managed/:id", async (c) =>
    c.json(
      await getManagedTaskDetail(store, c.get("actor"), parseUuidParam(c)),
    ),
  );

  router.post("/", async (c) =>
    c.json(await createTask(store, c.get("actor"), await c.req.json()), 201),
  );

  router.patch("/:id", async (c) =>
    c.json(
      await updateTask(
        store,
        c.get("actor"),
        parseUuidParam(c),
        await c.req.json(),
      ),
    ),
  );

  router.get("/evaluations", async (c) =>
    c.json(await listPendingEvaluations(store, c.get("actor"))),
  );

  router.post("/evaluations/:id", async (c) =>
    c.json(
      await evaluateAssignment(
        store,
        c.get("actor"),
        parseUuidParam(c),
        await c.req.json(),
      ),
    ),
  );

  router.get("/reports/monthly", async (c) =>
    c.json(
      await getMonthlyPerformanceReport(
        store,
        c.get("actor"),
        c.req.query("month"),
      ),
    ),
  );

  router.get("/reports/monthly/export", async (c) => {
    const { month, csv } = await exportMonthlyReportCsv(
      store,
      c.get("actor"),
      c.req.query("month"),
    );
    return csvAttachment(c, `kcf-performance-${month}.csv`, csv);
  });

  router.get("/reports/members/:userId", async (c) =>
    c.json(
      await getMemberMonthlyDetail(
        store,
        c.get("actor"),
        userIdSchema.parse(c.req.param("userId")),
        c.req.query("month"),
      ),
    ),
  );

  router.post("/points/adjust", async (c) =>
    c.json(
      await adjustMemberPoints(store, c.get("actor"), await c.req.json()),
      201,
    ),
  );

  return router;
}
