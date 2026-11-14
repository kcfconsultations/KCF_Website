import {
  aliasedTable,
  and,
  asc,
  desc,
  eq,
  inArray,
  isNull,
  ne,
  or,
  sql,
} from "drizzle-orm";
import { getDrizzle, schema, type Queryable } from "../../../db/index.js";
import { selectTaskColumns } from "./tasks.repository.columns.js";
import type { TasksRepository } from "./tasks.repository.js";

export function createTasksReadRepository(
  session: Queryable,
): Pick<
  TasksRepository,
  | "getMyAssignmentSummaryCounts"
  | "listMyUrgentAssignments"
  | "countPendingEvaluations"
  | "listUserAssignments"
  | "listManagedTasks"
  | "findManagedTaskWithCreator"
  | "listTaskAssignmentsWithPrivacy"
  | "listPendingEvaluations"
> {
  const orm = getDrizzle(session);
  const { taskAssignments, tasks, user } = schema;

  return {
    async getMyAssignmentSummaryCounts(
      userId,
      now,
      monthStartUtc,
      monthEndUtc,
    ) {
      const [row] = await orm
        .select({
          action_needed_count: sql<number>`count(*) filter (where ${taskAssignments.status} in ('assigned', 'revision_requested') and ${tasks.archivedAt} is null)::int`,
          overdue_count: sql<number>`count(*) filter (where ${taskAssignments.status} in ('assigned', 'revision_requested') and ${tasks.archivedAt} is null and ${tasks.deadline} < ${now.toISOString()}::timestamptz)::int`,
          waiting_evaluation_count: sql<number>`count(*) filter (where ${taskAssignments.status} = 'pending_evaluation')::int`,
          revision_requested_count: sql<number>`count(*) filter (where ${taskAssignments.status} = 'revision_requested' and ${tasks.archivedAt} is null)::int`,
          completed_this_month_count: sql<number>`count(*) filter (where ${taskAssignments.status} = 'completed' and ${taskAssignments.firstSubmittedAt} >= ${monthStartUtc.toISOString()}::timestamptz and ${taskAssignments.firstSubmittedAt} < ${monthEndUtc.toISOString()}::timestamptz)::int`,
          late_this_month_count: sql<number>`count(*) filter (where ${taskAssignments.isLate} = true and ${taskAssignments.firstSubmittedAt} >= ${monthStartUtc.toISOString()}::timestamptz and ${taskAssignments.firstSubmittedAt} < ${monthEndUtc.toISOString()}::timestamptz)::int`,
        })
        .from(taskAssignments)
        .innerJoin(tasks, eq(tasks.id, taskAssignments.taskId))
        .where(eq(taskAssignments.assigneeId, userId));

      return (
        row ?? {
          action_needed_count: 0,
          overdue_count: 0,
          waiting_evaluation_count: 0,
          revision_requested_count: 0,
          completed_this_month_count: 0,
          late_this_month_count: 0,
        }
      );
    },

    async listMyUrgentAssignments(userId) {
      return orm
        .select({
          assignment_id: taskAssignments.id,
          status: taskAssignments.status,
          evaluation_feedback: taskAssignments.evaluationFeedback,
          task_id: tasks.id,
          title: tasks.title,
          deadline: tasks.deadline,
          max_points: tasks.maxPoints,
          auto_award_points: tasks.autoAwardPoints,
          priority: tasks.priority,
          assigner_name: user.name,
        })
        .from(taskAssignments)
        .innerJoin(tasks, eq(tasks.id, taskAssignments.taskId))
        .innerJoin(user, eq(user.id, tasks.createdBy))
        .where(
          and(
            eq(taskAssignments.assigneeId, userId),
            inArray(taskAssignments.status, ["assigned", "revision_requested"]),
            isNull(tasks.archivedAt),
          ),
        )
        .orderBy(
          sql`case when ${taskAssignments.status} = 'revision_requested' then 0 else 1 end`,
          asc(tasks.deadline),
        )
        .limit(5);
    },

    async countPendingEvaluations(creatorId) {
      if (!creatorId) {
        const [row] = await orm
          .select({ count: sql<number>`count(*)::int` })
          .from(taskAssignments)
          .where(eq(taskAssignments.status, "pending_evaluation"));
        return row?.count ?? 0;
      }
      const [row] = await orm
        .select({ count: sql<number>`count(*)::int` })
        .from(taskAssignments)
        .innerJoin(tasks, eq(tasks.id, taskAssignments.taskId))
        .where(
          and(
            eq(taskAssignments.status, "pending_evaluation"),
            eq(tasks.createdBy, creatorId),
          ),
        );
      return row?.count ?? 0;
    },

    async listUserAssignments(userId) {
      const creator = aliasedTable(user, "creator");
      const evaluator = aliasedTable(user, "evaluator");

      return orm
        .select({
          assignment_id: taskAssignments.id,
          task_id: taskAssignments.taskId,
          status: taskAssignments.status,
          submission_note: taskAssignments.submissionNote,
          submission_links: taskAssignments.submissionLinks,
          first_submitted_at: taskAssignments.firstSubmittedAt,
          submitted_at: taskAssignments.submittedAt,
          is_late: taskAssignments.isLate,
          late_delay_seconds: taskAssignments.lateDelaySeconds,
          late_fallback: taskAssignments.lateFallback,
          awarded_points: taskAssignments.awardedPoints,
          evaluation_feedback: taskAssignments.evaluationFeedback,
          evaluated_at: taskAssignments.evaluatedAt,
          assigned_at: taskAssignments.createdAt,
          title: tasks.title,
          description: tasks.description,
          deadline: tasks.deadline,
          max_points: tasks.maxPoints,
          auto_award_points: tasks.autoAwardPoints,
          priority: tasks.priority,
          archived_at: tasks.archivedAt,
          assigner_name: creator.name,
          assigner_email: creator.email,
          evaluator_name: evaluator.name,
        })
        .from(taskAssignments)
        .innerJoin(tasks, eq(tasks.id, taskAssignments.taskId))
        .innerJoin(creator, eq(creator.id, tasks.createdBy))
        .leftJoin(evaluator, eq(evaluator.id, taskAssignments.evaluatedBy))
        .where(
          and(
            eq(taskAssignments.assigneeId, userId),
            or(
              isNull(tasks.archivedAt),
              eq(taskAssignments.status, "completed"),
            ),
            ne(taskAssignments.status, "cancelled"),
          ),
        )
        .orderBy(
          sql`case ${taskAssignments.status}
            when 'revision_requested' then 0
            when 'assigned' then 1
            when 'pending_evaluation' then 2
            else 3
          end`,
          sql`case when ${taskAssignments.status} in ('assigned', 'revision_requested')
            then extract(epoch from ${tasks.deadline})
            else -extract(epoch from coalesce(${taskAssignments.submittedAt}, ${taskAssignments.createdAt}))
          end asc`,
        );
    },

    async listManagedTasks(includeArchived) {
      return orm
        .select({
          ...selectTaskColumns,
          creator_name: user.name,
          creator_email: user.email,
          total_assignees: sql<number>`count(${taskAssignments.id}) filter (where ${taskAssignments.status} <> 'cancelled')::int`,
          completed_count: sql<number>`count(${taskAssignments.id}) filter (where ${taskAssignments.status} = 'completed')::int`,
          pending_evaluation_count: sql<number>`count(${taskAssignments.id}) filter (where ${taskAssignments.status} = 'pending_evaluation')::int`,
          revision_requested_count: sql<number>`count(${taskAssignments.id}) filter (where ${taskAssignments.status} = 'revision_requested')::int`,
          late_count: sql<number>`count(${taskAssignments.id}) filter (where ${taskAssignments.isLate} = true)::int`,
          overdue_count: sql<number>`count(${taskAssignments.id}) filter (where ${taskAssignments.status} in ('assigned', 'revision_requested') and ${tasks.deadline} < now())::int`,
        })
        .from(tasks)
        .innerJoin(user, eq(user.id, tasks.createdBy))
        .leftJoin(taskAssignments, eq(taskAssignments.taskId, tasks.id))
        .where(includeArchived ? undefined : isNull(tasks.archivedAt))
        .groupBy(tasks.id, user.name, user.email)
        .orderBy(desc(tasks.createdAt))
        .limit(100);
    },

    async findManagedTaskWithCreator(taskId) {
      const [row] = await orm
        .select({
          ...selectTaskColumns,
          creator_name: user.name,
          creator_email: user.email,
        })
        .from(tasks)
        .innerJoin(user, eq(user.id, tasks.createdBy))
        .where(eq(tasks.id, taskId))
        .limit(1);
      return row;
    },

    async listTaskAssignmentsWithPrivacy(taskId, includeSensitive) {
      const rows = await orm
        .select({
          assignment_id: taskAssignments.id,
          assignee_id: taskAssignments.assigneeId,
          status: taskAssignments.status,
          submitted_at: taskAssignments.submittedAt,
          first_submitted_at: taskAssignments.firstSubmittedAt,
          is_late: taskAssignments.isLate,
          late_delay_seconds: taskAssignments.lateDelaySeconds,
          late_fallback: taskAssignments.lateFallback,
          awarded_points: taskAssignments.awardedPoints,
          submission_note: taskAssignments.submissionNote,
          submission_links: taskAssignments.submissionLinks,
          evaluation_feedback: taskAssignments.evaluationFeedback,
          assignee_name: user.name,
          assignee_email: user.email,
          assignee_role: user.role,
        })
        .from(taskAssignments)
        .innerJoin(user, eq(user.id, taskAssignments.assigneeId))
        .where(eq(taskAssignments.taskId, taskId))
        .orderBy(sql`lower(${user.name}) asc`, sql`lower(${user.email}) asc`);

      if (includeSensitive) return rows;
      return rows.map((row) => ({
        ...row,
        awarded_points: null,
        submission_note: "",
        submission_links: [],
        evaluation_feedback: "",
      }));
    },

    async listPendingEvaluations(creatorId) {
      const assignee = aliasedTable(user, "assignee");
      const creator = aliasedTable(user, "creator");
      const conditions = [eq(taskAssignments.status, "pending_evaluation")];
      if (creatorId) conditions.push(eq(tasks.createdBy, creatorId));

      return orm
        .select({
          assignment_id: taskAssignments.id,
          task_id: taskAssignments.taskId,
          assignee_id: taskAssignments.assigneeId,
          status: taskAssignments.status,
          submission_note: taskAssignments.submissionNote,
          submission_links: taskAssignments.submissionLinks,
          first_submitted_at: taskAssignments.firstSubmittedAt,
          submitted_at: taskAssignments.submittedAt,
          is_late: taskAssignments.isLate,
          late_delay_seconds: taskAssignments.lateDelaySeconds,
          late_fallback: taskAssignments.lateFallback,
          evaluation_feedback: taskAssignments.evaluationFeedback,
          title: tasks.title,
          description: tasks.description,
          deadline: tasks.deadline,
          max_points: tasks.maxPoints,
          auto_award_points: tasks.autoAwardPoints,
          priority: tasks.priority,
          created_by: tasks.createdBy,
          assignee_name: assignee.name,
          assignee_email: assignee.email,
          assignee_role: assignee.role,
          creator_name: creator.name,
        })
        .from(taskAssignments)
        .innerJoin(tasks, eq(tasks.id, taskAssignments.taskId))
        .innerJoin(assignee, eq(assignee.id, taskAssignments.assigneeId))
        .innerJoin(creator, eq(creator.id, tasks.createdBy))
        .where(and(...conditions))
        .orderBy(asc(taskAssignments.submittedAt));
    },
  };
}
