import {
  submitTaskInput,
  evaluateTaskInput,
  getIstPeriodMonth,
} from "@kcf/contracts";
import { conflict, notFound, unprocessable } from "../../../shared/errors.js";
import { resolveUnitOfWork, type StoreInput } from "../../../uow.js";
import type { Actor } from "../../auth/auth.types.js";
import {
  requireTaskAssigner,
  requireTaskEvaluator,
} from "../../auth/authorization.js";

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
