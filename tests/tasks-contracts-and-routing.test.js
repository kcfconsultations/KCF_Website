import assert from "node:assert/strict";
import test from "node:test";
import {
  bulkInviteInput,
  cmsRoleSchema,
  createTaskInput,
  evaluateTaskInput,
  getIstMonthBounds,
  getIstPeriodMonth,
  manualPointAdjustmentInput,
  roleSchema,
  submitTaskInput,
} from "@kcf/contracts";

test("role schemas separate CMS access from full workspace membership", () => {
  assert.equal(cmsRoleSchema.safeParse("owner").success, true);
  assert.equal(cmsRoleSchema.safeParse("editor").success, true);
  assert.equal(cmsRoleSchema.safeParse("member").success, false);

  for (const role of ["owner", "editor", "member"]) {
    assert.equal(roleSchema.safeParse(role).success, true);
  }
});

test("IST period month calculation respects Asia/Kolkata UTC+05:30 boundaries", () => {
  // 2026-10-31 18:29:59 UTC == 2026-10-31 23:59:59 IST -> October
  assert.equal(getIstPeriodMonth("2026-10-31T18:29:59.000Z"), "2026-10");
  // 2026-10-31 18:30:00 UTC == 2026-11-01 00:00:00 IST -> November
  assert.equal(getIstPeriodMonth("2026-10-31T18:30:00.000Z"), "2026-11");
  // Year rollover: 2026-12-31 18:30:00 UTC == 2027-01-01 00:00:00 IST -> 2027-01
  assert.equal(getIstPeriodMonth("2026-12-31T18:30:00.000Z"), "2027-01");

  const novBounds = getIstMonthBounds("2026-11");
  assert.equal(novBounds.startUtc.toISOString(), "2026-10-31T18:30:00.000Z");
  assert.equal(novBounds.endUtc.toISOString(), "2026-11-30T18:30:00.000Z");
  assert.equal(novBounds.previousMonth, "2026-10");

  const janBounds = getIstMonthBounds("2026-01");
  assert.equal(janBounds.previousMonth, "2025-12");

  const decBounds = getIstMonthBounds("2026-12");
  assert.equal(decBounds.endUtc.toISOString(), "2026-12-31T18:30:00.000Z");
});

test("task, submission, evaluation, bulk invite, and point adjustment contracts enforce invariants", () => {
  // Requires at least one assignee or assignToAll
  assert.equal(
    createTaskInput.safeParse({
      title: "Market sizing deck",
      description: "Prepare 5 slides on Indian EV charging infrastructure.",
      deadline: "2026-11-15T18:30:00.000Z",
      maxPoints: 50,
      autoAwardPoints: false,
      assigneeIds: [],
      assignToAll: false,
    }).success,
    false,
  );

  const validTask = createTaskInput.parse({
    title: "Market sizing deck",
    description: "Prepare 5 slides on Indian EV charging infrastructure.",
    deadline: "2026-11-15T18:30:00.000Z",
    maxPoints: 50,
    autoAwardPoints: true,
    assignToAll: true,
  });
  assert.equal(validTask.priority, "medium");
  assert.equal(validTask.autoAwardPoints, true);

  // Submission links require HTTPS
  assert.equal(
    submitTaskInput.safeParse({
      note: "Draft link",
      links: [{ label: "Insecure", url: "http://example.com/doc" }],
    }).success,
    false,
  );
  assert.equal(
    submitTaskInput.safeParse({
      note: "Completed research deck",
      links: [{ label: "Google Slides", url: "https://docs.google.com/presentation/d/1" }],
    }).success,
    true,
  );

  // Revision requests require non-empty feedback
  assert.equal(
    evaluateTaskInput.safeParse({
      decision: "request_revision",
      feedback: "   ",
    }).success,
    false,
  );
  assert.equal(
    evaluateTaskInput.safeParse({
      decision: "approve",
      awardedPoints: 35,
      feedback: "Solid market sizing; cite TAM sources next time.",
    }).success,
    true,
  );

  // Manual point adjustments reject zero points and invalid months
  assert.equal(
    manualPointAdjustmentInput.safeParse({
      userId: "u1",
      points: 0,
      periodMonth: "2026-11",
      note: "No-op",
    }).success,
    false,
  );
  assert.equal(
    manualPointAdjustmentInput.safeParse({
      userId: "u1",
      points: -10,
      periodMonth: "2026-13",
      note: "Bad month",
    }).success,
    false,
  );

  // Bulk invite normalizes emails to lowercase
  const parsedBulk = bulkInviteInput.parse({
    emails: ["  Member1@KIIT.AC.IN ", "member2@kiit.ac.in"],
  });
  assert.deepEqual(parsedBulk.emails, [
    "member1@kiit.ac.in",
    "member2@kiit.ac.in",
  ]);
  assert.equal(parsedBulk.role, "member");
});

import { isAdminPath, isTasksPath } from "../apps/web/src/app/routes.js";
import {
  createTasksLoginPath,
  isProtectedTasksPath,
  safeTasksReturnTo,
  TASKS_OVERVIEW_PATH,
} from "../apps/web/src/features/member-website/tasks/config/routes.js";

test("task workspace routing isolates /tasks paths and prevents open redirects", () => {
  assert.equal(isTasksPath("/tasks"), true);
  assert.equal(isTasksPath("/tasks/overview"), true);
  assert.equal(isTasksPath("/tasks-other"), false);
  assert.equal(isAdminPath("/tasks/overview"), false);

  for (const section of [
    "overview",
    "my-tasks",
    "manage",
    "reviews",
    "reports",
  ]) {
    assert.equal(isProtectedTasksPath(`/tasks/${section}`), true);
  }
  assert.equal(isProtectedTasksPath("/tasks/login"), false);
  assert.equal(isProtectedTasksPath("/tasks/unknown"), false);

  assert.equal(
    createTasksLoginPath("/tasks/my-tasks?focus=abc"),
    "/tasks/login?returnTo=%2Ftasks%2Fmy-tasks%3Ffocus%3Dabc",
  );

  const origin = "https://kcfkiit.in";
  assert.equal(
    safeTasksReturnTo("/tasks/my-tasks?focus=123", origin),
    "/tasks/my-tasks?focus=123",
  );
  // Rejects external URLs, protocol-relative URLs, admin paths, and unknown routes
  for (const unsafe of [
    "https://evil.example/tasks/overview",
    "//evil.example/tasks/overview",
    "/admin/dashboard",
    "/tasks/login",
    "/tasks/not-a-section",
    "",
    null,
  ]) {
    assert.equal(safeTasksReturnTo(unsafe, origin), TASKS_OVERVIEW_PATH);
  }
});
