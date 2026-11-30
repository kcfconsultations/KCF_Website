import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import request from "supertest";
import { createApp } from "../apps/api/src/app.node.js";
import type { MailMessage } from "../apps/api/src/integrations/gmail.js";
import { deliverJob } from "../apps/api/src/modules/jobs/jobs.handlers.js";
import {
  evaluateAssignment,
  getMyPointHistory,
  getMyWorkspaceSummary,
  submitAssignment,
} from "../apps/api/src/modules/tasks/services/tasks.service.js";
import {
  getMemberMonthlyDetail,
  getMonthlyPerformanceReport,
} from "../apps/api/src/modules/tasks/services/tasks.reports.service.js";
import {
  createDatabase,
  HttpError,
  type Database,
} from "../apps/api/src/db/index.js";

const dbName = "kcf_tasks_test_" + randomUUID().replaceAll("-", "");
const baseUrl =
  process.env.TEST_DATABASE_URL ||
  "postgresql://kcf:local-development-only@localhost:5432/kcf";
const adminPool = new pg.Pool({ connectionString: baseUrl });
const origin = "http://localhost:5173";

let db: Database;
let app: ReturnType<typeof createApp>;

const owner = {
  id: "owner-1",
  role: "owner" as const,
  name: "Owner Lead",
  email: "owner@example.com",
};
const editor = {
  id: "editor-1",
  role: "editor" as const,
  name: "Project Editor",
  email: "editor@example.com",
};
const member = {
  id: "member-1",
  role: "member" as const,
  name: "Analyst Member",
  email: "member@example.com",
};

before(async () => {
  await adminPool.query(`CREATE DATABASE "${dbName}"`);
  const url = new URL(baseUrl);
  url.pathname = "/" + dbName;
  const pool = new pg.Pool({ connectionString: url.href });
  await migrate(drizzle(pool), {
    migrationsFolder: fileURLToPath(
      new URL("../apps/api/db/migrations", import.meta.url),
    ),
  });
  await pool.end();
  db = createDatabase(url.href);

  for (const u of [owner, editor, member]) {
    await db.query(
      `INSERT INTO "user" (id, name, email, "emailVerified", role, disabled)
       VALUES ($1, $2, $3, true, $4, false)`,
      [u.id, u.name, u.email, u.role],
    );
  }

  app = createApp(db, {
    handler: async () => new Response(null, { status: 404 }),
    resolve: async (req) => {
      const r = req.headers.get("x-test-role");
      if (r === "owner") return owner;
      if (r === "editor") return editor;
      if (r === "member") return member;
      throw new HttpError(401, "Sign in required");
    },
  });
});

after(async () => {
  await db?.close();
  if (/^kcf_tasks_test_[a-f0-9]+$/.test(dbName)) {
    await adminPool.query(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
  }
  await adminPool.end();
});

test("PostgreSQL task lifecycle, private point ledger, IST monthly report, and email outbox delivery", async () => {
  // 1. Broadcast instant task to all active members
  const created = await request(app)
    .post("/api/v1/tasks")
    .set("Origin", origin)
    .set("x-test-role", "editor")
    .send({
      title: "Weekly Industry Brief",
      description: "Summarize 3 key fintech developments",
      deadline: "2026-11-15T18:00:00Z",
      maxPoints: 40,
      autoAwardPoints: true,
      priority: "medium",
      assignToAll: true,
      notifyByEmail: true,
    })
    .expect(201);

  assert.equal(created.body.assigneeCount, 3);

  // Verify outbox email handler for task-assigned-email
  const jobRow = (
    await db.query(
      "SELECT * FROM outbox_jobs WHERE type = 'task-assigned-email' LIMIT 1",
    )
  ).rows[0];
  assert.ok(jobRow);
  const sentEmails: MailMessage[] = [];
  await deliverJob(db, jobRow, async (msg) => {
    sentEmails.push(msg);
    return "mock-msg-id";
  });
  assert.equal(sentEmails.length, 1);
  assert.match(
    sentEmails[0].subject,
    /New KCF task assigned: Weekly Industry Brief/,
  );
  assert.match(sentEmails[0].text, /\/tasks/);

  // 2. Member submits on time -> instant 40 points in 2026-11
  const memberList = await request(app)
    .get("/api/v1/tasks/my-assignments")
    .set("x-test-role", "member")
    .expect(200);
  assert.equal(memberList.body.length, 1);

  await submitAssignment(
    db,
    member,
    memberList.body[0].assignment_id,
    {
      note: "Completed summary",
      links: [{ label: "Doc", url: "https://docs.google.com/document/d/brief" }],
    },
    new Date("2026-11-10T10:00:00Z"),
  );

  // 3. Past-month evaluatory task submitted Oct 31 23:00 IST (17:30 UTC), evaluated Nov 2
  const octTask = await request(app)
    .post("/api/v1/tasks")
    .set("Origin", origin)
    .set("x-test-role", "owner")
    .send({
      title: "October Case Deck",
      description: "Final deck review",
      deadline: "2026-10-31T18:00:00Z",
      maxPoints: 100,
      autoAwardPoints: false,
      assigneeIds: [member.id],
      notifyByEmail: false,
    })
    .expect(201);

  const octAssignment = (
    await db.query("SELECT id FROM task_assignments WHERE task_id = $1", [
      octTask.body.id,
    ])
  ).rows[0];

  await submitAssignment(
    db,
    member,
    octAssignment.id,
    { note: "Deck ready", links: [] },
    new Date("2026-10-31T17:30:00Z"),
  );
  await evaluateAssignment(
    db,
    owner,
    octAssignment.id,
    { decision: "approve", awardedPoints: 90, feedback: "Crisp storytelling" },
    new Date("2026-11-02T09:00:00Z"),
  );

  // Verify outbox email handler for task-reviewed-email (approved)
  const reviewedJob = (
    await db.query(
      "SELECT * FROM outbox_jobs WHERE type = 'task-reviewed-email' AND payload->>'assignmentId' = $1 LIMIT 1",
      [octAssignment.id],
    )
  ).rows[0];
  assert.ok(reviewedJob);
  const reviewedEmails: MailMessage[] = [];
  await deliverJob(db, reviewedJob, async (msg) => {
    reviewedEmails.push(msg);
    return "mock-reviewed-id";
  });
  assert.equal(reviewedEmails.length, 1);
  assert.equal(
    reviewedEmails[0].subject,
    "Task evaluated: October Case Deck (90/100 pts)",
  );
  assert.match(reviewedEmails[0].text, /Points awarded: 90 \/ 100/);
  assert.match(reviewedEmails[0].text, /FEEDBACK\nCrisp storytelling/);
  assert.equal(reviewedEmails[0].html, undefined);

  // Partial unique index prevents duplicate task ledger insertion for same assignment
  await assert.rejects(() =>
    db.query(
      `INSERT INTO point_ledger (user_id, assignment_id, points, period_month, source_type, actor_id, note)
       VALUES ($1, $2, 10, '2026-10', 'task_evaluated', $3, 'duplicate')`,
      [member.id, octAssignment.id, owner.id],
    ),
  );

  // 4. Member workspace shows ONLY November points upfront (40), while October (90) is in pastMonths history
  const meSummary = await getMyWorkspaceSummary(
    db,
    member,
    new Date("2026-11-12T10:00:00Z"),
  );
  assert.equal(meSummary.currentMonth, "2026-11");
  assert.equal(meSummary.currentMonthPoints, 40);

  const history = await getMyPointHistory(
    db,
    member.id,
    new Date("2026-11-12T10:00:00Z"),
  );
  assert.equal(history.pastMonths.length, 1);
  assert.equal(history.pastMonths[0].period_month, "2026-10");
  assert.equal(history.pastMonths[0].total_points, 90);

  // 5. Owner monthly report for 2026-11 reflects 40 points and previousMonthPoints = 90
  const novReport = await getMonthlyPerformanceReport(
    db,
    owner,
    "2026-11",
    new Date("2026-11-12T10:00:00Z"),
  );
  assert.equal(novReport.kpis.totalPointsAwarded, 40);
  assert.equal(novReport.kpis.previousMonthPoints, 90);

  const memberDetail = await getMemberMonthlyDetail(
    db,
    owner,
    member.id,
    "2026-10",
    new Date("2026-11-12T10:00:00Z"),
  );
  assert.equal(memberDetail.monthPoints, 90);
  assert.equal(memberDetail.assignments.length, 1);
});
