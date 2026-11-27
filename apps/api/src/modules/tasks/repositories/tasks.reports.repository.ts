import {
  aliasedTable,
  and,
  asc,
  desc,
  eq,
  gte,
  isNotNull,
  isNull,
  lt,
  ne,
  or,
  sql,
} from "drizzle-orm";
import { getDrizzle, schema, type Queryable } from "../../../db/index.js";
import type { TasksRepository } from "./tasks.repository.js";

export function createTasksReportsRepository(
  session: Queryable,
): Pick<
  TasksRepository,
  | "aggregateLedgerByMonth"
  | "sumTotalPointsForMonth"
  | "countActiveTasksCreatedInRange"
  | "listReportAssignmentsInRange"
  | "listAgingPendingEvaluations"
  | "listDistinctLedgerMonths"
  | "listMemberMonthlyAssignments"
  | "listMemberMonthlyLedger"
> {
  const orm = getDrizzle(session);
  const { pointLedger, taskAssignments, tasks, user } = schema;

  return {
    async aggregateLedgerByMonth(periodMonth) {
      return orm
        .select({
          user_id: pointLedger.userId,
          month_points: sql<number>`coalesce(sum(${pointLedger.points}), 0)::int`,
          task_points: sql<number>`coalesce(sum(${pointLedger.points}) filter (where ${pointLedger.sourceType} in ('task_instant', 'task_evaluated')), 0)::int`,
          manual_adjustments: sql<number>`coalesce(sum(${pointLedger.points}) filter (where ${pointLedger.sourceType} = 'manual_adjustment'), 0)::int`,
        })
        .from(pointLedger)
        .where(eq(pointLedger.periodMonth, periodMonth))
        .groupBy(pointLedger.userId);
    },

    async sumTotalPointsForMonth(periodMonth) {
      const [row] = await orm
        .select({
          total_points: sql<number>`coalesce(sum(${pointLedger.points}), 0)::int`,
        })
        .from(pointLedger)
        .where(eq(pointLedger.periodMonth, periodMonth));
      return row?.total_points ?? 0;
    },

    async countActiveTasksCreatedInRange(startUtc, endUtc) {
      const [row] = await orm
        .select({ count: sql<number>`count(*)::int` })
        .from(tasks)
        .where(
          and(
            gte(tasks.createdAt, startUtc),
            lt(tasks.createdAt, endUtc),
            isNull(tasks.archivedAt),
          ),
        );
      return row?.count ?? 0;
    },

    async listReportAssignmentsInRange(startUtc, endUtc) {
      return orm
        .select({
          id: taskAssignments.id,
          assignee_id: taskAssignments.assigneeId,
          status: taskAssignments.status,
          first_submitted_at: taskAssignments.firstSubmittedAt,
          submitted_at: taskAssignments.submittedAt,
          is_late: taskAssignments.isLate,
          awarded_points: taskAssignments.awardedPoints,
          deadline: tasks.deadline,
          max_points: tasks.maxPoints,
          archived_at: tasks.archivedAt,
        })
        .from(taskAssignments)
        .innerJoin(tasks, eq(tasks.id, taskAssignments.taskId))
        .where(
          and(
            ne(taskAssignments.status, "cancelled"),
            or(
              and(
                isNotNull(taskAssignments.firstSubmittedAt),
                gte(taskAssignments.firstSubmittedAt, startUtc),
                lt(taskAssignments.firstSubmittedAt, endUtc),
              ),
              and(
                isNull(taskAssignments.firstSubmittedAt),
                isNull(tasks.archivedAt),
                gte(tasks.deadline, startUtc),
                lt(tasks.deadline, endUtc),
              ),
            ),
          ),
        );
    },

    async listAgingPendingEvaluations(submittedBeforeUtc) {
      const assignee = aliasedTable(user, "assignee");
      const creator = aliasedTable(user, "creator");

      return orm
        .select({
          assignment_id: taskAssignments.id,
          submitted_at: taskAssignments.submittedAt,
          is_late: taskAssignments.isLate,
          task_id: tasks.id,
          title: tasks.title,
          assignee_name: assignee.name,
          assignee_email: assignee.email,
          creator_name: creator.name,
        })
        .from(taskAssignments)
        .innerJoin(tasks, eq(tasks.id, taskAssignments.taskId))
        .innerJoin(assignee, eq(assignee.id, taskAssignments.assigneeId))
        .innerJoin(creator, eq(creator.id, tasks.createdBy))
        .where(
          and(
            eq(taskAssignments.status, "pending_evaluation"),
            isNotNull(taskAssignments.submittedAt),
            lt(taskAssignments.submittedAt, submittedBeforeUtc),
          ),
        )
        .orderBy(asc(taskAssignments.submittedAt))
        .limit(20);
    },

    async listDistinctLedgerMonths() {
      const rows = await orm
        .selectDistinct({ period_month: pointLedger.periodMonth })
        .from(pointLedger)
        .orderBy(desc(pointLedger.periodMonth))
        .limit(24);
      return rows.map((row) => row.period_month);
    },

    async listMemberMonthlyAssignments(userId, startUtc, endUtc) {
      const evaluator = aliasedTable(user, "evaluator");

      return orm
        .select({
          assignment_id: taskAssignments.id,
          task_id: taskAssignments.taskId,
          status: taskAssignments.status,
          first_submitted_at: taskAssignments.firstSubmittedAt,
          submitted_at: taskAssignments.submittedAt,
          is_late: taskAssignments.isLate,
          late_delay_seconds: taskAssignments.lateDelaySeconds,
          late_fallback: taskAssignments.lateFallback,
          awarded_points: taskAssignments.awardedPoints,
          evaluation_feedback: taskAssignments.evaluationFeedback,
          evaluated_at: taskAssignments.evaluatedAt,
          title: tasks.title,
          deadline: tasks.deadline,
          max_points: tasks.maxPoints,
          auto_award_points: tasks.autoAwardPoints,
          priority: tasks.priority,
          archived_at: tasks.archivedAt,
          evaluator_name: evaluator.name,
        })
        .from(taskAssignments)
        .innerJoin(tasks, eq(tasks.id, taskAssignments.taskId))
        .leftJoin(evaluator, eq(evaluator.id, taskAssignments.evaluatedBy))
        .where(
          and(
            eq(taskAssignments.assigneeId, userId),
            ne(taskAssignments.status, "cancelled"),
            or(
              and(
                isNotNull(taskAssignments.firstSubmittedAt),
                gte(taskAssignments.firstSubmittedAt, startUtc),
                lt(taskAssignments.firstSubmittedAt, endUtc),
              ),
              and(
                isNull(taskAssignments.firstSubmittedAt),
                isNull(tasks.archivedAt),
                gte(tasks.deadline, startUtc),
                lt(tasks.deadline, endUtc),
              ),
            ),
          ),
        )
        .orderBy(
          sql`coalesce(${taskAssignments.firstSubmittedAt}, ${tasks.deadline}) desc`,
        );
    },

    async listMemberMonthlyLedger(userId, periodMonth) {
      const actorUser = aliasedTable(user, "actor_user");

      return orm
        .select({
          id: pointLedger.id,
          points: pointLedger.points,
          period_month: pointLedger.periodMonth,
          source_type: pointLedger.sourceType,
          note: pointLedger.note,
          created_at: pointLedger.createdAt,
          actor_name: actorUser.name,
          task_title: tasks.title,
        })
        .from(pointLedger)
        .leftJoin(actorUser, eq(actorUser.id, pointLedger.actorId))
        .leftJoin(
          taskAssignments,
          eq(taskAssignments.id, pointLedger.assignmentId),
        )
        .leftJoin(tasks, eq(tasks.id, taskAssignments.taskId))
        .where(
          and(
            eq(pointLedger.userId, userId),
            eq(pointLedger.periodMonth, periodMonth),
          ),
        )
        .orderBy(desc(pointLedger.createdAt));
    },
  };
}
