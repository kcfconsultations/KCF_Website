import { and, desc, eq, lt, sql } from "drizzle-orm";
import { getDrizzle, schema, type Queryable } from "../../../db/index.js";
import { selectLedgerColumns } from "./tasks.repository.columns.js";
import type { TasksRepository } from "./tasks.repository.js";

export function createTasksPointsRepository(
  session: Queryable,
): Pick<
  TasksRepository,
  | "sumUserPointsForMonth"
  | "listUserPastMonthPoints"
  | "listUserRecentPointEntries"
  | "findMemberById"
  | "insertPointLedger"
> {
  const orm = getDrizzle(session);
  const { pointLedger, taskAssignments, tasks, user } = schema;

  return {
    async sumUserPointsForMonth(userId, periodMonth) {
      const [row] = await orm
        .select({
          total: sql<number>`coalesce(sum(${pointLedger.points}), 0)::int`,
        })
        .from(pointLedger)
        .where(
          and(
            eq(pointLedger.userId, userId),
            eq(pointLedger.periodMonth, periodMonth),
          ),
        );
      return row?.total ?? 0;
    },

    async listUserPastMonthPoints(userId, beforeMonth) {
      return orm
        .select({
          period_month: pointLedger.periodMonth,
          total_points: sql<number>`coalesce(sum(${pointLedger.points}), 0)::int`,
          tasks_rewarded: sql<number>`count(*) filter (where ${pointLedger.sourceType} in ('task_instant', 'task_evaluated'))::int`,
          adjustments_count: sql<number>`count(*) filter (where ${pointLedger.sourceType} = 'manual_adjustment')::int`,
        })
        .from(pointLedger)
        .where(
          and(
            eq(pointLedger.userId, userId),
            lt(pointLedger.periodMonth, beforeMonth),
          ),
        )
        .groupBy(pointLedger.periodMonth)
        .orderBy(desc(pointLedger.periodMonth))
        .limit(36);
    },

    async listUserRecentPointEntries(userId) {
      return orm
        .select({
          id: pointLedger.id,
          points: pointLedger.points,
          period_month: pointLedger.periodMonth,
          source_type: pointLedger.sourceType,
          note: pointLedger.note,
          created_at: pointLedger.createdAt,
          task_title: tasks.title,
          max_points: tasks.maxPoints,
        })
        .from(pointLedger)
        .leftJoin(
          taskAssignments,
          eq(taskAssignments.id, pointLedger.assignmentId),
        )
        .leftJoin(tasks, eq(tasks.id, taskAssignments.taskId))
        .where(eq(pointLedger.userId, userId))
        .orderBy(desc(pointLedger.createdAt))
        .limit(60);
    },

    async findMemberById(userId) {
      const [row] = await orm
        .select({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          disabled: user.disabled,
        })
        .from(user)
        .where(eq(user.id, userId))
        .limit(1);
      return row;
    },

    async insertPointLedger(input) {
      const [row] = await orm
        .insert(pointLedger)
        .values({
          userId: input.userId,
          assignmentId: input.assignmentId,
          points: input.points,
          periodMonth: input.periodMonth,
          sourceType: input.sourceType,
          actorId: input.actorId,
          note: input.note,
          createdAt: input.createdAt,
        })
        .returning(selectLedgerColumns);
      return row;
    },
  };
}
