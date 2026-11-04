import {
  aliasedTable,
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  ne,
  or,
  sql,
} from "drizzle-orm";
import {
  getDrizzle,
  schema,
  type Queryable,
} from "../../db/index.js";

export interface TaskRecord {
  id: string;
  title: string;
  description: string;
  deadline: Date;
  max_points: number;
  auto_award_points: boolean;
  priority: string;
  created_by: string;
  archived_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface TaskAssignmentRecord {
  id: string;
  task_id: string;
  assignee_id: string;
  status: string;
  submission_note: string;
  submission_links: unknown;
  first_submitted_at: Date | null;
  submitted_at: Date | null;
  is_late: boolean;
  late_delay_seconds: number;
  late_fallback: boolean;
  awarded_points: number | null;
  evaluated_by: string | null;
  evaluated_at: Date | null;
  evaluation_feedback: string;
  created_at: Date;
  updated_at: Date;
}

export interface PointLedgerRecord {
  id: string;
  user_id: string;
  assignment_id: string | null;
  points: number;
  period_month: string;
  source_type: string;
  actor_id: string | null;
  note: string;
  created_at: Date;
}

export interface WorkspaceAssignmentSummary {
  action_needed_count: number;
  overdue_count: number;
  waiting_evaluation_count: number;
  revision_requested_count: number;
  completed_this_month_count: number;
  late_this_month_count: number;
}

export interface UrgentAssignmentItem {
  assignment_id: string;
  status: string;
  evaluation_feedback: string;
  task_id: string;
  title: string;
  deadline: Date;
  max_points: number;
  auto_award_points: boolean;
  priority: string;
  assigner_name: string;
}

export interface PastMonthPointSummary {
  period_month: string;
  total_points: number;
  tasks_rewarded: number;
  adjustments_count: number;
}

export interface RecentPointLedgerItem {
  id: string;
  points: number;
  period_month: string;
  source_type: string;
  note: string;
  created_at: Date;
  task_title: string | null;
  max_points: number | null;
}

export interface MyAssignmentItem {
  assignment_id: string;
  task_id: string;
  status: string;
  submission_note: string;
  submission_links: unknown;
  first_submitted_at: Date | null;
  submitted_at: Date | null;
  is_late: boolean;
  late_delay_seconds: number;
  late_fallback: boolean;
  awarded_points: number | null;
  evaluation_feedback: string;
  evaluated_at: Date | null;
  assigned_at: Date;
  title: string;
  description: string;
  deadline: Date;
  max_points: number;
  auto_award_points: boolean;
  priority: string;
  archived_at: Date | null;
  assigner_name: string;
  assigner_email: string;
  evaluator_name: string | null;
}

export interface ActiveAssigneeRecord {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface ManagedTaskSummaryRow extends TaskRecord {
  creator_name: string;
  creator_email: string;
  total_assignees: number;
  completed_count: number;
  pending_evaluation_count: number;
  revision_requested_count: number;
  late_count: number;
  overdue_count: number;
}

export interface ManagedTaskAssignmentItem {
  assignment_id: string;
  assignee_id: string;
  status: string;
  submitted_at: Date | null;
  first_submitted_at: Date | null;
  is_late: boolean;
  late_delay_seconds: number;
  late_fallback: boolean;
  awarded_points: number | null;
  submission_note: string;
  submission_links: unknown;
  evaluation_feedback: string;
  assignee_name: string;
  assignee_email: string;
  assignee_role: string;
}

export interface SubmittableAssignmentRow extends TaskAssignmentRecord {
  title: string;
  deadline: Date;
  max_points: number;
  auto_award_points: boolean;
  archived_at: Date | null;
}

export interface EvaluatableAssignmentRow extends TaskAssignmentRecord {
  title: string;
  max_points: number;
  created_by: string;
}

export interface PendingEvaluationItem {
  assignment_id: string;
  task_id: string;
  assignee_id: string;
  status: string;
  submission_note: string;
  submission_links: unknown;
  first_submitted_at: Date | null;
  submitted_at: Date | null;
  is_late: boolean;
  late_delay_seconds: number;
  late_fallback: boolean;
  evaluation_feedback: string;
  title: string;
  description: string;
  deadline: Date;
  max_points: number;
  auto_award_points: boolean;
  priority: string;
  created_by: string;
  assignee_name: string;
  assignee_email: string;
  assignee_role: string;
  creator_name: string;
}

export interface MonthlyUserLedgerAggregate {
  user_id: string;
  month_points: number;
  task_points: number;
  manual_adjustments: number;
}

export interface ReportAssignmentSnapshot {
  id: string;
  assignee_id: string;
  status: string;
  first_submitted_at: Date | null;
  submitted_at: Date | null;
  is_late: boolean;
  awarded_points: number | null;
  deadline: Date;
  max_points: number;
  archived_at: Date | null;
}

export interface AgingEvaluationRow {
  assignment_id: string;
  submitted_at: Date | null;
  is_late: boolean;
  task_id: string;
  title: string;
  assignee_name: string;
  assignee_email: string;
  creator_name: string;
}

export interface MemberMonthlyAssignmentRow {
  assignment_id: string;
  task_id: string;
  status: string;
  first_submitted_at: Date | null;
  submitted_at: Date | null;
  is_late: boolean;
  late_delay_seconds: number;
  late_fallback: boolean;
  awarded_points: number | null;
  evaluation_feedback: string;
  evaluated_at: Date | null;
  title: string;
  deadline: Date;
  max_points: number;
  auto_award_points: boolean;
  priority: string;
  archived_at: Date | null;
  evaluator_name: string | null;
}

export interface MemberMonthlyLedgerRow {
  id: string;
  points: number;
  period_month: string;
  source_type: string;
  note: string;
  created_at: Date;
  actor_name: string | null;
  task_title: string | null;
}

export interface TasksRepository {
  sumUserPointsForMonth(userId: string, periodMonth: string): Promise<number>;
  getMyAssignmentSummaryCounts(
    userId: string,
    now: Date,
    monthStartUtc: Date,
    monthEndUtc: Date,
  ): Promise<WorkspaceAssignmentSummary>;
  listMyUrgentAssignments(userId: string): Promise<UrgentAssignmentItem[]>;
  countPendingEvaluations(creatorId?: string): Promise<number>;
  listUserPastMonthPoints(
    userId: string,
    beforeMonth: string,
  ): Promise<PastMonthPointSummary[]>;
  listUserRecentPointEntries(userId: string): Promise<RecentPointLedgerItem[]>;
  listUserAssignments(userId: string): Promise<MyAssignmentItem[]>;
  listActiveAssignees(): Promise<ActiveAssigneeRecord[]>;
  listActiveUserIds(filterIds?: string[]): Promise<string[]>;
  insertTask(input: {
    title: string;
    description: string;
    deadline: Date;
    maxPoints: number;
    autoAwardPoints: boolean;
    priority: string;
    createdBy: string;
  }): Promise<TaskRecord>;
  insertTaskAssignment(
    taskId: string,
    assigneeId: string,
    ignoreConflict?: boolean,
  ): Promise<{ id: string; assignee_id: string } | undefined>;
  findTaskForUpdate(taskId: string): Promise<TaskRecord | undefined>;
  getMaxAwardedPointsForTask(taskId: string): Promise<number>;
  updateTaskRecord(
    taskId: string,
    updates: {
      title: string;
      description: string;
      deadline: Date;
      maxPoints: number;
      autoAwardPoints: boolean;
      priority: string;
      archivedAt: Date | null;
    },
  ): Promise<TaskRecord>;
  cancelPendingAssignmentsForTask(taskId: string): Promise<void>;
  listManagedTasks(includeArchived: boolean): Promise<ManagedTaskSummaryRow[]>;
  findManagedTaskWithCreator(
    taskId: string,
  ): Promise<
    (TaskRecord & { creator_name: string; creator_email: string }) | undefined
  >;
  listTaskAssignmentsWithPrivacy(
    taskId: string,
    includeSensitive: boolean,
  ): Promise<ManagedTaskAssignmentItem[]>;
  findAssignmentForSubmitForUpdate(
    assignmentId: string,
    assigneeId: string,
  ): Promise<SubmittableAssignmentRow | undefined>;
  completeAssignmentInstantly(input: {
    assignmentId: string;
    note: string;
    links: unknown[];
    firstSubmittedAt: Date;
    now: Date;
    awardedPoints: number;
  }): Promise<TaskAssignmentRecord>;
  markAssignmentPendingEvaluation(input: {
    assignmentId: string;
    note: string;
    links: unknown[];
    firstSubmittedAt: Date;
    now: Date;
    isLate: boolean;
    lateDelaySeconds: number;
    lateFallback: boolean;
  }): Promise<TaskAssignmentRecord>;
  listPendingEvaluations(creatorId?: string): Promise<PendingEvaluationItem[]>;
  findAssignmentForEvaluationForUpdate(
    assignmentId: string,
  ): Promise<EvaluatableAssignmentRow | undefined>;
  approveAssignment(input: {
    assignmentId: string;
    awardedPoints: number;
    evaluatedBy: string;
    now: Date;
    feedback: string;
  }): Promise<TaskAssignmentRecord>;
  requestAssignmentRevision(input: {
    assignmentId: string;
    evaluatedBy: string;
    now: Date;
    feedback: string;
  }): Promise<TaskAssignmentRecord>;
  findMemberById(
    userId: string,
  ): Promise<
    | {
        id: string;
        name: string;
        email: string;
        role: string;
        disabled: boolean;
      }
    | undefined
  >;
  insertPointLedger(input: {
    userId: string;
    assignmentId: string | null;
    points: number;
    periodMonth: string;
    sourceType: "task_instant" | "task_evaluated" | "manual_adjustment";
    actorId: string;
    note: string;
    createdAt: Date;
  }): Promise<PointLedgerRecord>;
  aggregateLedgerByMonth(
    periodMonth: string,
  ): Promise<MonthlyUserLedgerAggregate[]>;
  sumTotalPointsForMonth(periodMonth: string): Promise<number>;
  countActiveTasksCreatedInRange(
    startUtc: Date,
    endUtc: Date,
  ): Promise<number>;
  listReportAssignmentsInRange(
    startUtc: Date,
    endUtc: Date,
  ): Promise<ReportAssignmentSnapshot[]>;
  listAgingPendingEvaluations(
    submittedBeforeUtc: Date,
  ): Promise<AgingEvaluationRow[]>;
  listDistinctLedgerMonths(): Promise<string[]>;
  listMemberMonthlyAssignments(
    userId: string,
    startUtc: Date,
    endUtc: Date,
  ): Promise<MemberMonthlyAssignmentRow[]>;
  listMemberMonthlyLedger(
    userId: string,
    periodMonth: string,
  ): Promise<MemberMonthlyLedgerRow[]>;
}

const selectTaskColumns = {
  id: schema.tasks.id,
  title: schema.tasks.title,
  description: schema.tasks.description,
  deadline: schema.tasks.deadline,
  max_points: schema.tasks.maxPoints,
  auto_award_points: schema.tasks.autoAwardPoints,
  priority: schema.tasks.priority,
  created_by: schema.tasks.createdBy,
  archived_at: schema.tasks.archivedAt,
  created_at: schema.tasks.createdAt,
  updated_at: schema.tasks.updatedAt,
};

const selectAssignmentColumns = {
  id: schema.taskAssignments.id,
  task_id: schema.taskAssignments.taskId,
  assignee_id: schema.taskAssignments.assigneeId,
  status: schema.taskAssignments.status,
  submission_note: schema.taskAssignments.submissionNote,
  submission_links: schema.taskAssignments.submissionLinks,
  first_submitted_at: schema.taskAssignments.firstSubmittedAt,
  submitted_at: schema.taskAssignments.submittedAt,
  is_late: schema.taskAssignments.isLate,
  late_delay_seconds: schema.taskAssignments.lateDelaySeconds,
  late_fallback: schema.taskAssignments.lateFallback,
  awarded_points: schema.taskAssignments.awardedPoints,
  evaluated_by: schema.taskAssignments.evaluatedBy,
  evaluated_at: schema.taskAssignments.evaluatedAt,
  evaluation_feedback: schema.taskAssignments.evaluationFeedback,
  created_at: schema.taskAssignments.createdAt,
  updated_at: schema.taskAssignments.updatedAt,
};

const selectLedgerColumns = {
  id: schema.pointLedger.id,
  user_id: schema.pointLedger.userId,
  assignment_id: schema.pointLedger.assignmentId,
  points: schema.pointLedger.points,
  period_month: schema.pointLedger.periodMonth,
  source_type: schema.pointLedger.sourceType,
  actor_id: schema.pointLedger.actorId,
  note: schema.pointLedger.note,
  created_at: schema.pointLedger.createdAt,
};

export function createDrizzleTasksRepository(
  session: Queryable,
): TasksRepository {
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

    async listActiveAssignees() {
      return orm
        .select({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        })
        .from(user)
        .where(eq(user.disabled, false))
        .orderBy(
          sql`case ${user.role} when 'member' then 0 when 'editor' then 1 else 2 end`,
          sql`lower(${user.name}) asc`,
          sql`lower(${user.email}) asc`,
        );
    },

    async listActiveUserIds(filterIds) {
      if (filterIds && filterIds.length === 0) return [];
      const conditions = [eq(user.disabled, false)];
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
