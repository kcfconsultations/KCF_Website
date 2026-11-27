import { createTaskInput, updateTaskInput } from "@kcf/contracts";
import { notFound, unprocessable } from "../../../shared/errors.js";
import { resolveUnitOfWork, type StoreInput } from "../../../uow.js";
import type { Actor } from "../../auth/auth.types.js";
import {
  requireTaskAssigner,
  requireTaskEvaluator,
} from "../../auth/authorization.js";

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
      const highestAwarded = await tx.tasks.getMaxAwardedPointsForTask(taskId);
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
