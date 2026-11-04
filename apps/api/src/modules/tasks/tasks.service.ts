import {
  createTaskInput,
  evaluateTaskInput,
  getIstMonthBounds,
  getIstPeriodMonth,
  manualPointAdjustmentInput,
  submitTaskInput,
  updateTaskInput,
} from "@kcf/contracts";
import { conflict, notFound, unprocessable } from "../../shared/errors.js";
import { resolveUnitOfWork, type StoreInput } from "../../uow.js";
import type { Actor } from "../auth/auth.types.js";
import {
  requireOwner,
  requireTaskAssigner,
  requireTaskEvaluator,
} from "../auth/authorization.js";

export async function getMyWorkspaceSummary(
  store: StoreInput,
  actor: Actor,
  now: Date = new Date(),
) {
  const uow = resolveUnitOfWork(store);
  const currentMonth = getIstPeriodMonth(now);
  const bounds = getIstMonthBounds(currentMonth);
  const canManage = actor.role === "owner" || actor.role === "editor";

  const [
    currentMonthPoints,
    summary,
    urgentAssignments,
    pendingReviewsCount,
  ] = await Promise.all([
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
          actor.role === "owner" ? undefined : actor.id,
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

export async function createTask(
  store: StoreInput,
  actor: Actor,
  rawInput: unknown,
) {
  requireTaskAssigner(actor);
  const input = createTaskInput.parse(rawInput);
  const uow = resolveUnitOfWork(store);

  return uow.transaction(async (tx) => {
    let targetIds: string[];
    if (input.assignToAll) {
      const ids = await tx.tasks.listActiveUserIds();
      if (ids.length === 0) {
        throw unprocessable("No active workspace members found");
      }
      targetIds = ids;
    } else {
      const uniqueIds = [...new Set(input.assigneeIds)];
      const validIds = await tx.tasks.listActiveUserIds(uniqueIds);
      if (validIds.length !== uniqueIds.length) {
        throw unprocessable(
          "One or more selected assignees do not exist or are disabled",
        );
      }
      targetIds = uniqueIds;
    }

    const task = await tx.tasks.insertTask({
      title: input.title,
      description: input.description,
      deadline: new Date(input.deadline),
      maxPoints: input.maxPoints,
      autoAwardPoints: input.autoAwardPoints,
      priority: input.priority,
      createdBy: actor.id,
    });

    const createdAssignments: { id: string; assignee_id: string }[] = [];
    for (const assigneeId of targetIds) {
      const assignment = await tx.tasks.insertTaskAssignment(
        task.id,
        assigneeId,
      );
      if (assignment) {
        createdAssignments.push(assignment);
        if (input.notifyByEmail) {
          await tx.enqueueJob("task-assigned-email", {
            assignmentId: assignment.id,
          });
        }
      }
    }

    await tx.recordAudit(
      actor.id,
      "create-task",
      task.id,
      null,
      {
        title: task.title,
        deadline: task.deadline,
        maxPoints: task.max_points,
        autoAwardPoints: task.auto_award_points,
        assigneeCount: createdAssignments.length,
      },
      actor.ipHash ?? null,
    );

    return {
      ...task,
      assigneeCount: createdAssignments.length,
    };
  });
}

export async function updateTask(
  store: StoreInput,
  actor: Actor,
  taskId: string,
  rawInput: unknown,
) {
  requireTaskAssigner(actor);
  const input = updateTaskInput.parse(rawInput);
  const uow = resolveUnitOfWork(store);

  return uow.transaction(async (tx) => {
    const existing = await tx.tasks.findTaskForUpdate(taskId);
    if (!existing) throw notFound("Task not found");
    requireTaskEvaluator(actor, existing.created_by);

    if (input.maxPoints !== undefined) {
      const highestAwarded =
        await tx.tasks.getMaxAwardedPointsForTask(taskId);
      if (highestAwarded > input.maxPoints) {
        throw unprocessable(
          `Max points cannot be set below already awarded points (${highestAwarded})`,
        );
      }
    }

    const nextArchivedAt =
      input.archived === undefined
        ? existing.archived_at
          ? new Date(existing.archived_at)
          : null
        : input.archived
          ? existing.archived_at
            ? new Date(existing.archived_at)
            : new Date()
          : null;

    const updated = await tx.tasks.updateTaskRecord(taskId, {
      title: input.title ?? existing.title,
      description: input.description ?? existing.description,
      deadline: input.deadline
        ? new Date(input.deadline)
        : new Date(existing.deadline),
      maxPoints: input.maxPoints ?? existing.max_points,
      autoAwardPoints: input.autoAwardPoints ?? existing.auto_award_points,
      priority: input.priority ?? existing.priority,
      archivedAt: nextArchivedAt,
    });

    if (input.cancelPending) {
      await tx.tasks.cancelPendingAssignmentsForTask(taskId);
    }

    let addedAssignees = 0;
    if (input.addAssigneeIds?.length) {
      const uniqueIds = [...new Set(input.addAssigneeIds)];
      const validIds = await tx.tasks.listActiveUserIds(uniqueIds);
      if (validIds.length !== uniqueIds.length) {
        throw unprocessable(
          "One or more added assignees do not exist or are disabled",
        );
      }
      for (const assigneeId of uniqueIds) {
        const inserted = await tx.tasks.insertTaskAssignment(
          taskId,
          assigneeId,
          true,
        );
        if (inserted) {
          addedAssignees += 1;
          await tx.enqueueJob("task-assigned-email", {
            assignmentId: inserted.id,
          });
        }
      }
    }

    await tx.recordAudit(
      actor.id,
      "update-task",
      taskId,
      {
        title: existing.title,
        deadline: existing.deadline,
        maxPoints: existing.max_points,
        autoAwardPoints: existing.auto_award_points,
        archivedAt: existing.archived_at,
      },
      {
        title: updated.title,
        deadline: updated.deadline,
        maxPoints: updated.max_points,
        autoAwardPoints: updated.auto_award_points,
        archivedAt: updated.archived_at,
        addedAssignees,
        cancelPending: Boolean(input.cancelPending),
      },
      actor.ipHash ?? null,
    );

    return updated;
  });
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
    can_manage: actor.role === "owner" || row.created_by === actor.id,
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

  const canEvaluate = actor.role === "owner" || task.created_by === actor.id;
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

export async function submitAssignment(
  store: StoreInput,
  actor: Actor,
  assignmentId: string,
  rawInput: unknown,
  now: Date = new Date(),
) {
  const input = submitTaskInput.parse(rawInput);
  const uow = resolveUnitOfWork(store);

  return uow.transaction(async (tx) => {
    const row = await tx.tasks.findAssignmentForSubmitForUpdate(
      assignmentId,
      actor.id,
    );
    if (!row) throw notFound("Task assignment not found");
    if (row.archived_at || row.status === "cancelled") {
      throw conflict("This task is no longer accepting submissions");
    }
    if (row.status === "completed") {
      throw conflict("This task is already completed");
    }
    if (row.status === "pending_evaluation") {
      throw conflict("This submission is already waiting for evaluation");
    }

    const firstSubmittedAt = row.first_submitted_at
      ? new Date(row.first_submitted_at)
      : now;
    const deadlineDate = new Date(row.deadline);
    const isLate = firstSubmittedAt.getTime() > deadlineDate.getTime();
    const lateDelaySeconds = isLate
      ? Math.max(
          1,
          Math.floor(
            (firstSubmittedAt.getTime() - deadlineDate.getTime()) / 1000,
          ),
        )
      : 0;

    // Instant allocation applies only on an on-time initial submission.
    // Late submissions or requested revisions route to evaluator review.
    const instantComplete = Boolean(
      row.auto_award_points && !isLate && row.status === "assigned",
    );
    const lateFallback = Boolean(row.auto_award_points && isLate);

    if (instantComplete) {
      const periodMonth = getIstPeriodMonth(firstSubmittedAt);
      const updated = await tx.tasks.completeAssignmentInstantly({
        assignmentId,
        note: input.note,
        links: input.links,
        firstSubmittedAt,
        now,
        awardedPoints: row.max_points,
      });

      await tx.tasks.insertPointLedger({
        userId: actor.id,
        assignmentId,
        points: row.max_points,
        periodMonth,
        sourceType: "task_instant",
        actorId: actor.id,
        note: `Instant completion: ${row.title}`,
        createdAt: now,
      });

      await tx.recordAudit(
        actor.id,
        "submit-task-instant",
        assignmentId,
        { status: row.status },
        {
          status: "completed",
          awardedPoints: row.max_points,
          periodMonth,
        },
        actor.ipHash ?? null,
      );

      return updated;
    }

    const updated = await tx.tasks.markAssignmentPendingEvaluation({
      assignmentId,
      note: input.note,
      links: input.links,
      firstSubmittedAt,
      now,
      isLate,
      lateDelaySeconds,
      lateFallback,
    });

    await tx.recordAudit(
      actor.id,
      "submit-task-for-evaluation",
      assignmentId,
      { status: row.status },
      {
        status: "pending_evaluation",
        isLate,
        lateFallback,
      },
      actor.ipHash ?? null,
    );

    return updated;
  });
}

export async function listPendingEvaluations(store: StoreInput, actor: Actor) {
  requireTaskAssigner(actor);
  return resolveUnitOfWork(store).tasks.listPendingEvaluations(
    actor.role === "owner" ? undefined : actor.id,
  );
}

export async function evaluateAssignment(
  store: StoreInput,
  actor: Actor,
  assignmentId: string,
  rawInput: unknown,
  now: Date = new Date(),
) {
  requireTaskAssigner(actor);
  const input = evaluateTaskInput.parse(rawInput);
  const uow = resolveUnitOfWork(store);

  return uow.transaction(async (tx) => {
    const row =
      await tx.tasks.findAssignmentForEvaluationForUpdate(assignmentId);
    if (!row) throw notFound("Submission not found");
    requireTaskEvaluator(actor, row.created_by);

    if (row.status !== "pending_evaluation") {
      throw conflict("Only submissions waiting for evaluation can be reviewed");
    }

    if (input.decision === "approve") {
      if (input.awardedPoints > row.max_points) {
        throw unprocessable(
          `Awarded points cannot exceed task maximum (${row.max_points})`,
        );
      }
      const attributionTimestamp = row.first_submitted_at
        ? new Date(row.first_submitted_at)
        : now;
      const periodMonth = getIstPeriodMonth(attributionTimestamp);

      const updated = await tx.tasks.approveAssignment({
        assignmentId,
        awardedPoints: input.awardedPoints,
        evaluatedBy: actor.id,
        now,
        feedback: input.feedback,
      });

      await tx.tasks.insertPointLedger({
        userId: row.assignee_id,
        assignmentId,
        points: input.awardedPoints,
        periodMonth,
        sourceType: "task_evaluated",
        actorId: actor.id,
        note: input.feedback || `Evaluated: ${row.title}`,
        createdAt: now,
      });

      await tx.enqueueJob("task-reviewed-email", { assignmentId });

      await tx.recordAudit(
        actor.id,
        "approve-task-submission",
        assignmentId,
        { status: row.status },
        {
          status: "completed",
          awardedPoints: input.awardedPoints,
          maxPoints: row.max_points,
          periodMonth,
        },
        actor.ipHash ?? null,
      );

      return updated;
    }

    const updated = await tx.tasks.requestAssignmentRevision({
      assignmentId,
      evaluatedBy: actor.id,
      now,
      feedback: input.feedback,
    });

    await tx.enqueueJob("task-reviewed-email", { assignmentId });

    await tx.recordAudit(
      actor.id,
      "request-task-revision",
      assignmentId,
      { status: row.status },
      { status: "revision_requested", feedback: input.feedback },
      actor.ipHash ?? null,
    );

    return updated;
  });
}

export async function adjustMemberPoints(
  store: StoreInput,
  actor: Actor,
  rawInput: unknown,
  now: Date = new Date(),
) {
  requireOwner(actor);
  const input = manualPointAdjustmentInput.parse(rawInput);
  const uow = resolveUnitOfWork(store);

  return uow.transaction(async (tx) => {
    const member = await tx.tasks.findMemberById(input.userId);
    if (!member) throw notFound("Member not found");

    const ledgerRow = await tx.tasks.insertPointLedger({
      userId: input.userId,
      assignmentId: null,
      points: input.points,
      periodMonth: input.periodMonth,
      sourceType: "manual_adjustment",
      actorId: actor.id,
      note: input.note,
      createdAt: now,
    });

    await tx.recordAudit(
      actor.id,
      "adjust-member-points",
      input.userId,
      null,
      {
        ledgerId: ledgerRow.id,
        points: input.points,
        periodMonth: input.periodMonth,
        note: input.note,
      },
      actor.ipHash ?? null,
    );

    return ledgerRow;
  });
}
