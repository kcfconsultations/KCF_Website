import {
  getIstMonthBounds,
  getIstPeriodMonth,
  periodMonthSchema,
} from "@kcf/contracts";
import { formatCsv } from "../../../shared/csv.js";
import { notFound } from "../../../shared/errors.js";
import { resolveUnitOfWork, type StoreInput } from "../../../uow.js";
import type { Actor } from "../../auth/auth.types.js";
import { requireOwner } from "../../auth/authorization.js";

const REPORT_EXPORT_HEADERS = [
  "period_month",
  "name",
  "email",
  "role",
  "total_points",
  "task_points",
  "manual_adjustments",
  "assigned_count",
  "completed_count",
  "on_time_submissions",
  "late_submissions",
  "overdue_unsubmitted",
  "pending_evaluation",
  "on_time_rate_percent",
  "quality_score_percent",
] as const;

function computeRate(numerator: number, denominator: number): number | null {
  if (denominator <= 0) return null;
  return Math.round((numerator / denominator) * 100);
}

export async function getMonthlyPerformanceReport(
  store: StoreInput,
  actor: Actor,
  rawMonth?: string,
  now: Date = new Date(),
) {
  requireOwner(actor);
  const repo = resolveUnitOfWork(store).tasks;
  const currentMonth = getIstPeriodMonth(now);
  const month = rawMonth ? periodMonthSchema.parse(rawMonth) : currentMonth;
  const bounds = getIstMonthBounds(month);
  const overdueCutoffMs = Math.min(now.getTime(), bounds.endUtc.getTime());
  const agingCutoffUtc = new Date(now.getTime() - 48 * 60 * 60 * 1000);

  const [
    users,
    ledgerRows,
    previousMonthPoints,
    tasksCreatedCount,
    assignmentRows,
    agingReviewRows,
    distinctMonths,
  ] = await Promise.all([
    repo.listActiveAssignees(),
    repo.aggregateLedgerByMonth(month),
    repo.sumTotalPointsForMonth(bounds.previousMonth),
    repo.countActiveTasksCreatedInRange(bounds.startUtc, bounds.endUtc),
    repo.listReportAssignmentsInRange(bounds.startUtc, bounds.endUtc),
    repo.listAgingPendingEvaluations(agingCutoffUtc),
    repo.listDistinctLedgerMonths(),
  ]);

  const ledgerByUser = new Map<
    string,
    { month_points: number; task_points: number; manual_adjustments: number }
  >();
  let totalPointsAwarded = 0;
  for (const row of ledgerRows) {
    totalPointsAwarded += Number(row.month_points || 0);
    ledgerByUser.set(row.user_id, {
      month_points: Number(row.month_points || 0),
      task_points: Number(row.task_points || 0),
      manual_adjustments: Number(row.manual_adjustments || 0),
    });
  }

  type Bucket = {
    assignedCount: number;
    submittedCount: number;
    onTimeSubmittedCount: number;
    completedCount: number;
    lateSubmissionsCount: number;
    overdueCount: number;
    pendingEvaluationCount: number;
    completedAwardedSum: number;
    completedMaxSum: number;
  };
  const emptyBucket = (): Bucket => ({
    assignedCount: 0,
    submittedCount: 0,
    onTimeSubmittedCount: 0,
    completedCount: 0,
    lateSubmissionsCount: 0,
    overdueCount: 0,
    pendingEvaluationCount: 0,
    completedAwardedSum: 0,
    completedMaxSum: 0,
  });

  const buckets = new Map<string, Bucket>();
  const clubBucket = emptyBucket();

  for (const row of assignmentRows) {
    const b = buckets.get(row.assignee_id) || emptyBucket();
    buckets.set(row.assignee_id, b);

    const record = (target: Bucket) => {
      target.assignedCount += 1;
      const hasSubmitted = Boolean(row.first_submitted_at);
      if (hasSubmitted) {
        target.submittedCount += 1;
        if (row.is_late) {
          target.lateSubmissionsCount += 1;
        } else {
          target.onTimeSubmittedCount += 1;
        }
      } else if (
        (row.status === "assigned" || row.status === "revision_requested") &&
        !row.archived_at &&
        new Date(row.deadline).getTime() < overdueCutoffMs
      ) {
        target.overdueCount += 1;
      }

      if (row.status === "completed") {
        target.completedCount += 1;
        target.completedAwardedSum += Number(row.awarded_points ?? 0);
        target.completedMaxSum += Number(row.max_points ?? 0);
      } else if (row.status === "pending_evaluation") {
        target.pendingEvaluationCount += 1;
      }
    };

    record(b);
    record(clubBucket);
  }

  const members = users.map((user) => {
    const pts = ledgerByUser.get(user.id) || {
      month_points: 0,
      task_points: 0,
      manual_adjustments: 0,
    };
    const b = buckets.get(user.id) || emptyBucket();
    const onTimeRatePercent = computeRate(
      b.onTimeSubmittedCount,
      b.submittedCount + b.overdueCount,
    );
    const qualityPercent = computeRate(
      b.completedAwardedSum,
      b.completedMaxSum,
    );

    return {
      userId: user.id,
      name: user.name || "",
      email: user.email || "",
      role: user.role,
      monthPoints: pts.month_points,
      taskPoints: pts.task_points,
      manualAdjustments: pts.manual_adjustments,
      assignedCount: b.assignedCount,
      completedCount: b.completedCount,
      onTimeSubmissionsCount: b.onTimeSubmittedCount,
      lateSubmissionsCount: b.lateSubmissionsCount,
      overdueCount: b.overdueCount,
      pendingEvaluationCount: b.pendingEvaluationCount,
      onTimeRatePercent,
      qualityPercent,
    };
  });

  const availableMonths = Array.from(
    new Set([currentMonth, month, bounds.previousMonth, ...distinctMonths]),
  ).sort((a, b) => b.localeCompare(a));

  const memberAlerts = members
    .filter((m) => m.overdueCount > 0 || m.lateSubmissionsCount >= 2)
    .map((m) => ({
      userId: m.userId,
      name: m.name || m.email,
      email: m.email,
      overdueCount: m.overdueCount,
      lateSubmissionsCount: m.lateSubmissionsCount,
    }));

  const agingReviews = agingReviewRows.map((r) => ({
    assignmentId: r.assignment_id,
    taskId: r.task_id,
    title: r.title,
    assigneeName: r.assignee_name || r.assignee_email,
    creatorName: r.creator_name || "",
    submittedAt: r.submitted_at,
    waitingHours: Math.max(
      48,
      Math.floor(
        (now.getTime() - new Date(r.submitted_at!).getTime()) /
          (60 * 60 * 1000),
      ),
    ),
  }));

  return {
    month,
    previousMonth: bounds.previousMonth,
    availableMonths,
    kpis: {
      totalPointsAwarded,
      previousMonthPoints: Number(previousMonthPoints),
      pointsDelta: totalPointsAwarded - Number(previousMonthPoints),
      tasksCreatedCount: Number(tasksCreatedCount),
      assignmentsTotal: clubBucket.assignedCount,
      completedCount: clubBucket.completedCount,
      onTimeSubmissionsCount: clubBucket.onTimeSubmittedCount,
      lateSubmissionsCount: clubBucket.lateSubmissionsCount,
      overdueUnsubmittedCount: clubBucket.overdueCount,
      pendingEvaluationCount: clubBucket.pendingEvaluationCount,
      onTimeRatePercent: computeRate(
        clubBucket.onTimeSubmittedCount,
        clubBucket.submittedCount + clubBucket.overdueCount,
      ),
      averageQualityPercent: computeRate(
        clubBucket.completedAwardedSum,
        clubBucket.completedMaxSum,
      ),
    },
    alerts: {
      membersNeedingAttention: memberAlerts,
      agingEvaluations: agingReviews,
    },
    members,
    generatedAt: now.toISOString(),
  };
}

export async function getMemberMonthlyDetail(
  store: StoreInput,
  actor: Actor,
  userId: string,
  rawMonth?: string,
  now: Date = new Date(),
) {
  requireOwner(actor);
  const repo = resolveUnitOfWork(store).tasks;
  const month = rawMonth
    ? periodMonthSchema.parse(rawMonth)
    : getIstPeriodMonth(now);
  const bounds = getIstMonthBounds(month);

  const member = await repo.findMemberById(userId);
  if (!member) throw notFound("Member not found");

  const [assignments, ledger] = await Promise.all([
    repo.listMemberMonthlyAssignments(userId, bounds.startUtc, bounds.endUtc),
    repo.listMemberMonthlyLedger(userId, month),
  ]);

  const monthPoints = ledger.reduce(
    (sum, r) => sum + Number(r.points || 0),
    0,
  );

  return {
    member,
    month,
    monthPoints,
    assignments,
    ledger,
  };
}

export async function exportMonthlyReportCsv(
  store: StoreInput,
  actor: Actor,
  rawMonth?: string,
  now: Date = new Date(),
) {
  const uow = resolveUnitOfWork(store);
  const report = await getMonthlyPerformanceReport(uow, actor, rawMonth, now);
  await uow.recordAudit(
    actor.id,
    "export-monthly-task-report",
    report.month,
    null,
    { count: report.members.length },
    actor.ipHash ?? null,
  );

  const csv = formatCsv(
    REPORT_EXPORT_HEADERS,
    report.members.map((m) => [
      report.month,
      m.name,
      m.email,
      m.role,
      m.monthPoints,
      m.taskPoints,
      m.manualAdjustments,
      m.assignedCount,
      m.completedCount,
      m.onTimeSubmissionsCount,
      m.lateSubmissionsCount,
      m.overdueCount,
      m.pendingEvaluationCount,
      m.onTimeRatePercent ?? "",
      m.qualityPercent ?? "",
    ]),
  );

  return {
    month: report.month,
    csv,
  };
}
