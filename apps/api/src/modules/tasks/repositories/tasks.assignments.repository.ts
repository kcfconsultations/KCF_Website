import { and, eq } from "drizzle-orm";
import { getDrizzle, schema, type Queryable } from "../../../db/index.js";
import { selectAssignmentColumns } from "./tasks.repository.columns.js";
import type { TasksRepository } from "./tasks.repository.js";

export function createTasksAssignmentsRepository(
  session: Queryable,
): Pick<
  TasksRepository,
  | "findAssignmentForSubmitForUpdate"
  | "completeAssignmentInstantly"
  | "markAssignmentPendingEvaluation"
  | "findAssignmentForEvaluationForUpdate"
  | "approveAssignment"
  | "requestAssignmentRevision"
> {
  const orm = getDrizzle(session);
  const { taskAssignments, tasks } = schema;

  return {
    async findAssignmentForSubmitForUpdate(assignmentId, assigneeId) {
      const [row] = await orm
        .select({
          ...selectAssignmentColumns,
          title: tasks.title,
          deadline: tasks.deadline,
          max_points: tasks.maxPoints,
          auto_award_points: tasks.autoAwardPoints,
          archived_at: tasks.archivedAt,
        })
        .from(taskAssignments)
        .innerJoin(tasks, eq(tasks.id, taskAssignments.taskId))
        .where(
          and(
            eq(taskAssignments.id, assignmentId),
            eq(taskAssignments.assigneeId, assigneeId),
          ),
        )
        .for("update");
      return row;
    },

    async completeAssignmentInstantly(input) {
      const [row] = await orm
        .update(taskAssignments)
        .set({
          status: "completed",
          submissionNote: input.note,
          submissionLinks: input.links,
          firstSubmittedAt: input.firstSubmittedAt,
          submittedAt: input.now,
          isLate: false,
          lateDelaySeconds: 0,
          lateFallback: false,
          awardedPoints: input.awardedPoints,
          evaluatedAt: input.now,
          updatedAt: input.now,
        })
        .where(eq(taskAssignments.id, input.assignmentId))
        .returning(selectAssignmentColumns);
      return row;
    },

    async markAssignmentPendingEvaluation(input) {
      const [row] = await orm
        .update(taskAssignments)
        .set({
          status: "pending_evaluation",
          submissionNote: input.note,
          submissionLinks: input.links,
          firstSubmittedAt: input.firstSubmittedAt,
          submittedAt: input.now,
          isLate: input.isLate,
          lateDelaySeconds: input.lateDelaySeconds,
          lateFallback: input.lateFallback,
          updatedAt: input.now,
        })
        .where(eq(taskAssignments.id, input.assignmentId))
        .returning(selectAssignmentColumns);
      return row;
    },

    async findAssignmentForEvaluationForUpdate(assignmentId) {
      const [row] = await orm
        .select({
          ...selectAssignmentColumns,
          title: tasks.title,
          max_points: tasks.maxPoints,
          created_by: tasks.createdBy,
        })
        .from(taskAssignments)
        .innerJoin(tasks, eq(tasks.id, taskAssignments.taskId))
        .where(eq(taskAssignments.id, assignmentId))
        .for("update");
      return row;
    },

    async approveAssignment(input) {
      const [row] = await orm
        .update(taskAssignments)
        .set({
          status: "completed",
          awardedPoints: input.awardedPoints,
          evaluatedBy: input.evaluatedBy,
          evaluatedAt: input.now,
          evaluationFeedback: input.feedback,
          updatedAt: input.now,
        })
        .where(eq(taskAssignments.id, input.assignmentId))
        .returning(selectAssignmentColumns);
      return row;
    },

    async requestAssignmentRevision(input) {
      const [row] = await orm
        .update(taskAssignments)
        .set({
          status: "revision_requested",
          evaluatedBy: input.evaluatedBy,
          evaluatedAt: input.now,
          evaluationFeedback: input.feedback,
          updatedAt: input.now,
        })
        .where(eq(taskAssignments.id, input.assignmentId))
        .returning(selectAssignmentColumns);
      return row;
    },
  };
}
