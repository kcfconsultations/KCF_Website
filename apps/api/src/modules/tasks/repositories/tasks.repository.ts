import type { Queryable } from "../../../db/index.js";
import type { SubmitTaskRequest } from "@kcf/contracts";
import { createTasksPointsRepository } from "./tasks.points.repository.js";
import { createTasksReadRepository } from "./tasks.read.repository.js";
import { createTasksManagementRepository } from "./tasks.management.repository.js";
import { createTasksAssignmentsRepository } from "./tasks.assignments.repository.js";
import { createTasksReportsRepository } from "./tasks.reports.repository.js";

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
    links: NonNullable<SubmitTaskRequest["links"]>;
    firstSubmittedAt: Date;
    now: Date;
    awardedPoints: number;
  }): Promise<TaskAssignmentRecord>;
  markAssignmentPendingEvaluation(input: {
    assignmentId: string;
    note: string;
    links: NonNullable<SubmitTaskRequest["links"]>;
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
  findMemberById(userId: string): Promise<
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
  countActiveTasksCreatedInRange(startUtc: Date, endUtc: Date): Promise<number>;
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

export function createDrizzleTasksRepository(
  session: Queryable,
): TasksRepository {
  return {
    ...createTasksPointsRepository(session),
    ...createTasksReadRepository(session),
    ...createTasksManagementRepository(session),
    ...createTasksAssignmentsRepository(session),
    ...createTasksReportsRepository(session),
  };
}
