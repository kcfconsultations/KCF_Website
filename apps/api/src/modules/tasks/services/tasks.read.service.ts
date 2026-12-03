import {
  getIstMonthBounds,
  getIstPeriodMonth,
  isCmsRole,
  isOwnerRole,
} from "@kcf/contracts";
import { notFound } from "../../../shared/errors.js";
import { resolveUnitOfWork, type StoreInput } from "../../../uow.js";
import type { Actor } from "../../auth/auth.types.js";
import { requireTaskAssigner } from "../../auth/authorization.js";

export async function getMyWorkspaceSummary(
  store: StoreInput,
  actor: Actor,
  now: Date = new Date(),
) {
  const uow = resolveUnitOfWork(store);
  const currentMonth = getIstPeriodMonth(now);
  const bounds = getIstMonthBounds(currentMonth);
  const canManage = isCmsRole(actor.role);

  const [currentMonthPoints, summary, urgentAssignments, pendingReviewsCount] =
    await Promise.all([
      uow.tasks.sumUserPointsForMonth(actor.id, currentMonth),
      uow.tasks.getMyAssignmentSummaryCounts(
        actor.id,
        now,
        bounds.startUtc,
        bounds.endUtc,
      ),
      uow.tasks.listMyUrgentAssignments(actor.id),
      canManage
        ? uow.tasks.countPendingEvaluations(
            isOwnerRole(actor.role) ? undefined : actor.id,
          )
        : Promise.resolve(0),
    ]);

  return {
    user: {
      id: actor.id,
      name: actor.name || "",
      email: actor.email || "",
      role: actor.role,
    },
    currentMonth,
    currentMonthPoints,
    summary,
    urgentAssignments,
    pendingReviewsCount,
    updatedAt: now.toISOString(),
  };
}

export async function getMyPointHistory(
  store: StoreInput,
  userId: string,
  now: Date = new Date(),
) {
  const uow = resolveUnitOfWork(store);
  const currentMonth = getIstPeriodMonth(now);
  const [pastMonths, recentEntries] = await Promise.all([
    uow.tasks.listUserPastMonthPoints(userId, currentMonth),
    uow.tasks.listUserRecentPointEntries(userId),
  ]);

  return {
    currentMonth,
    pastMonths,
    recentEntries,
  };
}

export async function listMyAssignments(
  store: StoreInput,
  userId: string,
  filter = "all",
) {
  const rows = await resolveUnitOfWork(store).tasks.listUserAssignments(userId);
  if (filter === "action") {
    return rows.filter(
      (r) => r.status === "assigned" || r.status === "revision_requested",
    );
  }
  if (filter === "waiting") {
    return rows.filter((r) => r.status === "pending_evaluation");
  }
  if (filter === "completed") {
    return rows.filter((r) => r.status === "completed");
  }
  return rows;
}

export async function listActiveAssignees(store: StoreInput, actor: Actor) {
  requireTaskAssigner(actor);
  return resolveUnitOfWork(store).tasks.listActiveAssignees();
}
export async function listManagedTasks(
  store: StoreInput,
  actor: Actor,
  includeArchived = false,
) {
  requireTaskAssigner(actor);
  const rows =
    await resolveUnitOfWork(store).tasks.listManagedTasks(includeArchived);
  return rows.map((row) => ({
    ...row,
    can_manage: isOwnerRole(actor.role) || row.created_by === actor.id,
  }));
}

export async function getManagedTaskDetail(
  store: StoreInput,
  actor: Actor,
  taskId: string,
) {
  requireTaskAssigner(actor);
  const uow = resolveUnitOfWork(store);
  const task = await uow.tasks.findManagedTaskWithCreator(taskId);
  if (!task) throw notFound("Task not found");

  const canEvaluate = isOwnerRole(actor.role) || task.created_by === actor.id;
  // Privacy rule: only Owners or the Editor who owns this task see awarded points on individual submissions.
  const assignments = await uow.tasks.listTaskAssignmentsWithPrivacy(
    taskId,
    canEvaluate,
  );

  return {
    ...task,
    can_manage: canEvaluate,
    assignments,
  };
}
export async function listPendingEvaluations(store: StoreInput, actor: Actor) {
  requireTaskAssigner(actor);
  return resolveUnitOfWork(store).tasks.listPendingEvaluations(
    isOwnerRole(actor.role) ? undefined : actor.id,
  );
}
