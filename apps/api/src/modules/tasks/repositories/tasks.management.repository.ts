import { and, asc, eq, inArray, ne, sql } from "drizzle-orm";
import { OFFICE_ROLE } from "@kcf/contracts";
import { getDrizzle, schema, type Queryable } from "../../../db/index.js";
import { selectTaskColumns } from "./tasks.repository.columns.js";
import type { TasksRepository } from "./tasks.repository.js";

export function createTasksManagementRepository(
  session: Queryable,
): Pick<
  TasksRepository,
  | "listActiveAssignees"
  | "listActiveUserIds"
  | "insertTask"
  | "insertTaskAssignment"
  | "findTaskForUpdate"
  | "getMaxAwardedPointsForTask"
  | "updateTaskRecord"
  | "cancelPendingAssignmentsForTask"
> {
  const orm = getDrizzle(session);
  const { taskAssignments, tasks, user } = schema;

  return {
    async listActiveAssignees() {
      return orm
        .select({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        })
        .from(user)
        .where(and(eq(user.disabled, false), ne(user.role, OFFICE_ROLE)))
        .orderBy(
          sql`case ${user.role} when 'member' then 0 when 'editor' then 1 else 2 end`,
          sql`lower(${user.name}) asc`,
          sql`lower(${user.email}) asc`,
        );
    },

    async listActiveUserIds(filterIds) {
      if (filterIds && filterIds.length === 0) return [];
      const conditions = [eq(user.disabled, false), ne(user.role, OFFICE_ROLE)];
      if (filterIds) conditions.push(inArray(user.id, filterIds));
      const rows = await orm
        .select({ id: user.id })
        .from(user)
        .where(and(...conditions))
        .orderBy(asc(user.id));
      return rows.map((row) => row.id);
    },

    async insertTask(input) {
      const [row] = await orm
        .insert(tasks)
        .values({
          title: input.title,
          description: input.description,
          deadline: input.deadline,
          maxPoints: input.maxPoints,
          autoAwardPoints: input.autoAwardPoints,
          priority: input.priority,
          createdBy: input.createdBy,
        })
        .returning(selectTaskColumns);
      return row;
    },

    async insertTaskAssignment(taskId, assigneeId, ignoreConflict = false) {
      const query = orm.insert(taskAssignments).values({
        taskId,
        assigneeId,
        status: "assigned",
      });

      const rows = ignoreConflict
        ? await query
            .onConflictDoNothing({
              target: [taskAssignments.taskId, taskAssignments.assigneeId],
            })
            .returning({
              id: taskAssignments.id,
              assignee_id: taskAssignments.assigneeId,
            })
        : await query.returning({
            id: taskAssignments.id,
            assignee_id: taskAssignments.assigneeId,
          });
      return rows[0];
    },

    async findTaskForUpdate(taskId) {
      const [row] = await orm
        .select(selectTaskColumns)
        .from(tasks)
        .where(eq(tasks.id, taskId))
        .for("update");
      return row;
    },

    async getMaxAwardedPointsForTask(taskId) {
      const [row] = await orm
        .select({
          max_awarded: sql<number>`coalesce(max(${taskAssignments.awardedPoints}), 0)::int`,
        })
        .from(taskAssignments)
        .where(
          and(
            eq(taskAssignments.taskId, taskId),
            eq(taskAssignments.status, "completed"),
          ),
        );
      return row?.max_awarded ?? 0;
    },

    async updateTaskRecord(taskId, updates) {
      const [row] = await orm
        .update(tasks)
        .set({
          title: updates.title,
          description: updates.description,
          deadline: updates.deadline,
          maxPoints: updates.maxPoints,
          autoAwardPoints: updates.autoAwardPoints,
          priority: updates.priority,
          archivedAt: updates.archivedAt,
          updatedAt: sql`now()`,
        })
        .where(eq(tasks.id, taskId))
        .returning(selectTaskColumns);
      return row;
    },

    async cancelPendingAssignmentsForTask(taskId) {
      await orm
        .update(taskAssignments)
        .set({
          status: "cancelled",
          updatedAt: sql`now()`,
        })
        .where(
          and(
            eq(taskAssignments.taskId, taskId),
            inArray(taskAssignments.status, ["assigned", "revision_requested"]),
          ),
        );
    },
  };
}
