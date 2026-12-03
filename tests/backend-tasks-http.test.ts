import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import request from "supertest";
import { createApp } from "../apps/api/src/app.node.js";
import { config } from "../apps/api/src/config/env.js";
import type { AuthAdapter } from "../apps/api/src/modules/auth/auth.types.js";
import { exportMonthlyReportCsv } from "../apps/api/src/modules/tasks/services/tasks.reports.service.js";
import type {
  PointLedgerRecord,
  TaskAssignmentRecord,
  TaskRecord,
  TasksRepository,
} from "../apps/api/src/modules/tasks/repositories/tasks.repository.js";
import {
  evaluateAssignment,
  submitAssignment,
} from "../apps/api/src/modules/tasks/services/tasks.service.js";
import { HttpError } from "../apps/api/src/shared/errors.js";
import type { TransactionalScope, UnitOfWork } from "../apps/api/src/uow.js";
import { DatabaseUniqueViolationError } from "../apps/api/src/db/index.js";

const origin = config.origins[0];

function unimplementedRepo<T>(name: string): T {
  return new Proxy({} as object, {
    get(_target, prop) {
      return async () => {
        throw new Error(`Unexpected repository call: ${name}.${String(prop)}`);
      };
    },
  }) as T;
}

const noStore: UnitOfWork = {
  administrators: unimplementedRepo("administrators"),
  audit: unimplementedRepo("audit"),
  auth: unimplementedRepo("auth"),
  content: unimplementedRepo("content"),
  dashboard: unimplementedRepo("dashboard"),
  events: unimplementedRepo("events"),
  eventAuth: unimplementedRepo("eventAuth"),
  inquiries: unimplementedRepo("inquiries"),
  jobs: unimplementedRepo("jobs"),
  media: unimplementedRepo("media"),
  security: unimplementedRepo("security"),
  tasks: unimplementedRepo("tasks"),
  async ping() {
    throw new Error("Unexpected ping");
  },
  async recordAudit() {
    throw new Error("Unexpected audit");
  },
  async enqueueJob() {
    throw new Error("Unexpected enqueueJob");
  },
  async transaction() {
    throw new Error("Unexpected transaction");
  },
};

const roleAuth: AuthAdapter = {
  handler: async () => new Response(null, { status: 204 }),
  async resolve(req) {
    const role = req.headers.get("x-test-role");
    const id = req.headers.get("x-test-user") || `${role}-id`;
    if (role === "owner" || role === "editor" || role === "member") {
      return {
        id,
        role,
        email: `${id}@example.com`,
        name: id,
      };
    }
    throw new HttpError(401, "Sign in required");
  },
};

function createInMemoryTaskUnitOfWork() {
  const users = new Map([
    [
      "owner-1",
      {
        id: "owner-1",
        name: "Aarav Owner",
        email: "owner@example.com",
        role: "owner",
        disabled: false,
      },
    ],
    [
      "editor-1",
      {
        id: "editor-1",
        name: "Diya Editor",
        email: "editor1@example.com",
        role: "editor",
        disabled: false,
      },
    ],
    [
      "editor-2",
      {
        id: "editor-2",
        name: "Kabir Editor",
        email: "editor2@example.com",
        role: "editor",
        disabled: false,
      },
    ],
    [
      "member-1",
      {
        id: "member-1",
        name: "=Riya Member",
        email: "member1@example.com",
        role: "member",
        disabled: false,
      },
    ],
  ]);

  const tasks = new Map<string, TaskRecord>();
  const assignments = new Map<string, TaskAssignmentRecord>();
  const ledger: PointLedgerRecord[] = [];
  const audits: { actorId: string; action: string; target: string }[] = [];
  const outbox: { kind: string; payload: unknown }[] = [];

  const tasksRepo: TasksRepository = {
    ...unimplementedRepo<TasksRepository>("tasks"),

    async listActiveAssignees() {
      return [...users.values()]
        .filter((u) => !u.disabled)
        .map(({ id, name, email, role }) => ({ id, name, email, role }));
    },

    async listActiveUserIds(filterIds) {
      if (!filterIds) {
        return [...users.values()]
          .filter((u) => !u.disabled)
          .map((u) => u.id);
      }
      return filterIds.filter((id) => {
        const u = users.get(id);
        return Boolean(u && !u.disabled);
      });
    },

    async insertTask(input) {
      const now = new Date();
      const row: TaskRecord = {
        id: randomUUID(),
        title: input.title,
        description: input.description,
        deadline: input.deadline,
        max_points: input.maxPoints,
        auto_award_points: input.autoAwardPoints,
        priority: input.priority,
        created_by: input.createdBy,
        archived_at: null,
        created_at: now,
        updated_at: now,
      };
      tasks.set(row.id, row);
      return row;
    },

    async insertTaskAssignment(taskId, assigneeId, ignoreConflict = false) {
      const existing = [...assignments.values()].find(
        (a) => a.task_id === taskId && a.assignee_id === assigneeId,
      );
      if (existing) {
        if (ignoreConflict) return undefined;
        throw new DatabaseUniqueViolationError();
      }
      const now = new Date();
      const row: TaskAssignmentRecord = {
        id: randomUUID(),
        task_id: taskId,
        assignee_id: assigneeId,
        status: "assigned",
        submission_note: "",
        submission_links: [],
        first_submitted_at: null,
        submitted_at: null,
        is_late: false,
        late_delay_seconds: 0,
        late_fallback: false,
        awarded_points: null,
        evaluated_by: null,
        evaluated_at: null,
        evaluation_feedback: "",
        created_at: now,
        updated_at: now,
      };
      assignments.set(row.id, row);
      return { id: row.id, assignee_id: row.assignee_id };
    },

    async findAssignmentForSubmitForUpdate(assignmentId, assigneeId) {
      const a = assignments.get(assignmentId);
      if (!a || a.assignee_id !== assigneeId) return undefined;
      const t = tasks.get(a.task_id)!;
      return {
        ...a,
        title: t.title,
        deadline: t.deadline,
        max_points: t.max_points,
        auto_award_points: t.auto_award_points,
        archived_at: t.archived_at,
      };
    },

    async completeAssignmentInstantly(input) {
      const a = assignments.get(input.assignmentId)!;
      Object.assign(a, {
        status: "completed",
        submission_note: input.note,
        submission_links: structuredClone(input.links),
        first_submitted_at: input.firstSubmittedAt,
        submitted_at: input.now,
        is_late: false,
        late_delay_seconds: 0,
        late_fallback: false,
        awarded_points: input.awardedPoints,
        evaluated_at: input.now,
        updated_at: input.now,
      });
      return { ...a };
    },

    async markAssignmentPendingEvaluation(input) {
      const a = assignments.get(input.assignmentId)!;
      Object.assign(a, {
        status: "pending_evaluation",
        submission_note: input.note,
        submission_links: structuredClone(input.links),
        first_submitted_at: input.firstSubmittedAt,
        submitted_at: input.now,
        is_late: input.isLate,
        late_delay_seconds: input.lateDelaySeconds,
        late_fallback: input.lateFallback,
        updated_at: input.now,
      });
      return { ...a };
    },

    async findAssignmentForEvaluationForUpdate(assignmentId) {
      const a = assignments.get(assignmentId);
      if (!a) return undefined;
      const t = tasks.get(a.task_id)!;
      return {
        ...a,
        title: t.title,
        max_points: t.max_points,
        created_by: t.created_by,
      };
    },

    async approveAssignment(input) {
      const a = assignments.get(input.assignmentId)!;
      Object.assign(a, {
        status: "completed",
        awarded_points: input.awardedPoints,
        evaluated_by: input.evaluatedBy,
        evaluated_at: input.now,
        evaluation_feedback: input.feedback,
        updated_at: input.now,
      });
      return { ...a };
    },

    async requestAssignmentRevision(input) {
      const a = assignments.get(input.assignmentId)!;
      Object.assign(a, {
        status: "revision_requested",
        evaluated_by: input.evaluatedBy,
        evaluated_at: input.now,
        evaluation_feedback: input.feedback,
        updated_at: input.now,
      });
      return { ...a };
    },

    async findMemberById(userId) {
      return users.get(userId);
    },

    async insertPointLedger(input) {
      if (
        input.assignmentId &&
        ledger.some((l) => l.assignment_id === input.assignmentId)
      ) {
        throw new DatabaseUniqueViolationError();
      }
      const entry: PointLedgerRecord = {
        id: randomUUID(),
        user_id: input.userId,
        assignment_id: input.assignmentId,
        points: input.points,
        period_month: input.periodMonth,
        source_type: input.sourceType,
        actor_id: input.actorId,
        note: input.note,
        created_at: input.createdAt,
      };
      ledger.push(entry);
      return entry;
    },

    async aggregateLedgerByMonth(periodMonth) {
      const grouped = new Map<
        string,
        {
          user_id: string;
          month_points: number;
          task_points: number;
          manual_adjustments: number;
        }
      >();
      for (const l of ledger.filter((x) => x.period_month === periodMonth)) {
        const g = grouped.get(l.user_id) || {
          user_id: l.user_id,
          month_points: 0,
          task_points: 0,
          manual_adjustments: 0,
        };
        g.month_points += l.points;
        if (l.source_type === "manual_adjustment") {
          g.manual_adjustments += l.points;
        } else {
          g.task_points += l.points;
        }
        grouped.set(l.user_id, g);
      }
      return [...grouped.values()];
    },

    async sumTotalPointsForMonth(periodMonth) {
      return ledger
        .filter((x) => x.period_month === periodMonth)
        .reduce((sum, x) => sum + x.points, 0);
    },

    async countActiveTasksCreatedInRange(startUtc, endUtc) {
      const startMs = startUtc.getTime();
      const endMs = endUtc.getTime();
      return [...tasks.values()].filter((t) => {
        const ms = t.created_at.getTime();
        return !t.archived_at && ms >= startMs && ms < endMs;
      }).length;
    },

    async listReportAssignmentsInRange(startUtc, endUtc) {
      const startMs = startUtc.getTime();
      const endMs = endUtc.getTime();
      return [...assignments.values()]
        .map((a) => {
          const t = tasks.get(a.task_id)!;
          return {
            id: a.id,
            assignee_id: a.assignee_id,
            status: a.status,
            first_submitted_at: a.first_submitted_at,
            submitted_at: a.submitted_at,
            is_late: a.is_late,
            awarded_points: a.awarded_points,
            deadline: t.deadline,
            max_points: t.max_points,
            archived_at: t.archived_at,
          };
        })
        .filter((r) => {
          if (r.status === "cancelled") return false;
          if (r.first_submitted_at) {
            const ms = r.first_submitted_at.getTime();
            return ms >= startMs && ms < endMs;
          }
          const dMs = r.deadline.getTime();
          return !r.archived_at && dMs >= startMs && dMs < endMs;
        });
    },

    async listAgingPendingEvaluations() {
      return [];
    },

    async listDistinctLedgerMonths() {
      return [...new Set(ledger.map((l) => l.period_month))];
    },
  };

  const scope: TransactionalScope = {
    ...noStore,
    tasks: tasksRepo,
    async recordAudit(actorId, action, target) {
      audits.push({ actorId, action, target });
    },
    async enqueueJob(kind, payload) {
      outbox.push({ kind, payload });
    },
  };

  const uow: UnitOfWork = {
    ...scope,
    async ping() {},
    async transaction<T>(fn: (tx: TransactionalScope) => Promise<T>) {
      return fn(scope);
    },
  };

  return { uow, tasks, assignments, ledger, audits, outbox };
}

test("task routes enforce authentication and strict role permissions", async () => {
  const app = createApp(noStore, roleAuth);

  // Anonymous requests receive uncached 401
  for (const path of [
    "me",
    "me/points-history",
    "my-assignments",
    "assignees",
    "managed",
    "evaluations",
    "reports/monthly",
  ]) {
    const res = await request(app).get(`/api/v1/tasks/${path}`).expect(401);
    assert.equal(res.headers["cache-control"], "no-store");
  }

  // Member role is blocked from management, evaluation, and monthly club reports
  for (const path of [
    "assignees",
    "managed",
    "evaluations",
    "reports/monthly",
    "reports/monthly/export",
    "reports/members/member-1",
  ]) {
    await request(app)
      .get(`/api/v1/tasks/${path}`)
      .set("x-test-role", "member")
      .expect(403);
  }
  await request(app)
    .post("/api/v1/tasks")
    .set("Origin", origin)
    .set("x-test-role", "member")
    .send({})
    .expect(403);
  await request(app)
    .post("/api/v1/tasks/points/adjust")
    .set("Origin", origin)
    .set("x-test-role", "member")
    .send({})
    .expect(403);

  // Editor role can assign/evaluate own tasks, but cannot access club-wide monthly reports or manual adjustments
  for (const path of [
    "reports/monthly",
    "reports/monthly/export",
    "reports/members/member-1",
  ]) {
    await request(app)
      .get(`/api/v1/tasks/${path}`)
      .set("x-test-role", "editor")
      .expect(403);
  }
  await request(app)
    .post("/api/v1/tasks/points/adjust")
    .set("Origin", origin)
    .set("x-test-role", "editor")
    .send({
      userId: "member-1",
      points: 10,
      periodMonth: "2026-11",
      note: "Bonus",
    })
    .expect(403);
});

test("instant allocation awards maxPoints on time and falls back to pending_evaluation when submitted late", async () => {
  const state = createInMemoryTaskUnitOfWork();
  const app = createApp(state.uow, roleAuth);

  // Editor-1 creates an instant-award task
  const createRes = await request(app)
    .post("/api/v1/tasks")
    .set("Origin", origin)
    .set("x-test-role", "editor")
    .set("x-test-user", "editor-1")
    .send({
      title: "Submit slide deck",
      description: "Upload final client deck link",
      deadline: "2026-11-10T12:00:00Z",
      maxPoints: 50,
      autoAwardPoints: true,
      priority: "high",
      assigneeIds: ["member-1", "editor-2"],
      notifyByEmail: true,
    })
    .expect(201);

  assert.equal(createRes.body.assigneeCount, 2);
  assert.equal(state.outbox.length, 2);

  const allAssignments = [...state.assignments.values()];
  const memberAssignment = allAssignments.find(
    (a) => a.assignee_id === "member-1",
  )!;
  const secondAssignment = allAssignments.find(
    (a) => a.assignee_id === "editor-2",
  )!;

  // 1. On-time submission -> instant completed + 50 points in 2026-11
  const onTimeResult = await submitAssignment(
    state.uow,
    { id: "member-1", role: "member" },
    memberAssignment.id,
    {
      note: "Submitted ahead of deadline",
      links: [
        { label: "Deck", url: "https://docs.google.com/presentation/d/1" },
      ],
    },
    new Date("2026-11-09T10:00:00Z"),
  );
  assert.equal(onTimeResult.status, "completed");
  assert.equal(onTimeResult.awarded_points, 50);
  assert.equal(onTimeResult.is_late, false);
  assert.equal(state.ledger.length, 1);
  assert.equal(state.ledger[0].points, 50);
  assert.equal(state.ledger[0].period_month, "2026-11");
  assert.equal(state.ledger[0].source_type, "task_instant");

  // 2. Late submission on an autoAwardPoints=true task -> automatically routed to pending_evaluation with late_fallback=true
  const lateResult = await submitAssignment(
    state.uow,
    { id: "editor-2", role: "editor" },
    secondAssignment.id,
    {
      note: "Sorry for the delay",
      links: [],
    },
    new Date("2026-11-10T14:00:00Z"),
  );
  assert.equal(lateResult.status, "pending_evaluation");
  assert.equal(lateResult.is_late, true);
  assert.equal(lateResult.late_fallback, true);
  assert.equal(lateResult.awarded_points, null);
  assert.equal(state.ledger.length, 1);
});

test("evaluatory workflow enforces creator ownership, revision loop, IST submission-month attribution, and formula-safe CSV export", async () => {
  const state = createInMemoryTaskUnitOfWork();
  const app = createApp(state.uow, roleAuth);

  // Editor-1 creates an evaluatory task due at end of October IST
  await request(app)
    .post("/api/v1/tasks")
    .set("Origin", origin)
    .set("x-test-role", "editor")
    .set("x-test-user", "editor-1")
    .send({
      title: "October Market Sizing",
      description: "Build bottom-up TAM model",
      deadline: "2026-10-31T18:00:00Z",
      maxPoints: 100,
      autoAwardPoints: false,
      assigneeIds: ["member-1"],
      notifyByEmail: false,
    })
    .expect(201);

  const assignment = [...state.assignments.values()][0];

  // Member submits at 2026-10-31T17:30:00Z -> 23:00 IST on Oct 31 -> period_month = "2026-10"
  await submitAssignment(
    state.uow,
    { id: "member-1", role: "member" },
    assignment.id,
    {
      note: "Initial draft",
      links: [
        { label: "Sheet", url: "https://docs.google.com/spreadsheets/d/1" },
      ],
    },
    new Date("2026-10-31T17:30:00Z"),
  );

  // Editor-2 (not creator) cannot evaluate Editor-1's task
  await assert.rejects(
    () =>
      evaluateAssignment(
        state.uow,
        { id: "editor-2", role: "editor" },
        assignment.id,
        { decision: "approve", awardedPoints: 80, feedback: "Looks good" },
      ),
    (err: any) => err instanceof HttpError && err.status === 403,
  );

  // Editor-1 requests revision on Nov 1
  const rev = await evaluateAssignment(
    state.uow,
    { id: "editor-1", role: "editor" },
    assignment.id,
    {
      decision: "request_revision",
      feedback: "Add source citations for tier-2 cities",
    },
    new Date("2026-11-01T08:00:00Z"),
  );
  assert.equal(rev.status, "revision_requested");

  // Member resubmits on Nov 2 — first_submitted_at remains Oct 31 IST!
  const resub = await submitAssignment(
    state.uow,
    { id: "member-1", role: "member" },
    assignment.id,
    {
      note: "Added tier-2 sources",
      links: [
        {
          label: "Updated Sheet",
          url: "https://docs.google.com/spreadsheets/d/2",
        },
      ],
    },
    new Date("2026-11-02T09:00:00Z"),
  );
  assert.equal(resub.status, "pending_evaluation");
  assert.equal(resub.first_submitted_at?.toISOString(), "2026-10-31T17:30:00.000Z");

  // Cannot exceed maxPoints
  await assert.rejects(
    () =>
      evaluateAssignment(
        state.uow,
        { id: "owner-1", role: "owner" },
        assignment.id,
        { decision: "approve", awardedPoints: 120, feedback: "Too high" },
      ),
    (err: any) => err instanceof HttpError && err.status === 422,
  );

  // Owner approves with 85/100 points in November -> credited to 2026-10 (submission month in IST)
  const approved = await evaluateAssignment(
    state.uow,
    { id: "owner-1", role: "owner" },
    assignment.id,
    {
      decision: "approve",
      awardedPoints: 85,
      feedback: "Strong model after citations",
    },
    new Date("2026-11-03T06:00:00Z"),
  );
  assert.equal(approved.status, "completed");
  assert.equal(approved.awarded_points, 85);
  assert.equal(state.ledger.length, 1);
  assert.equal(state.ledger[0].period_month, "2026-10");
  assert.equal(state.ledger[0].points, 85);

  // Owner adds manual adjustment of +15 for 2026-10 via HTTP
  await request(app)
    .post("/api/v1/tasks/points/adjust")
    .set("Origin", origin)
    .set("x-test-role", "owner")
    .set("x-test-user", "owner-1")
    .send({
      userId: "member-1",
      points: 15,
      periodMonth: "2026-10",
      note: "Workshop facilitation bonus",
    })
    .expect(201);

  // Export CSV for 2026-10 and verify totals + formula-injection neutralization ("'=Riya Member")
  const exported = await exportMonthlyReportCsv(
    state.uow,
    { id: "owner-1", role: "owner" },
    "2026-10",
    new Date("2026-11-03T10:00:00Z"),
  );
  assert.equal(exported.month, "2026-10");
  assert.match(exported.csv, /"'=Riya Member"/);
  assert.match(exported.csv, /"100","85","15"/);
  assert.ok(
    state.audits.some((a) => a.action === "export-monthly-task-report"),
  );
});
