import React from "react";
import { AlertTriangle, Award, BarChart3, Clock } from "lucide-react";
import StatCard from "../../../components/StatCard.jsx";
import { formatIstMonthLabel } from "../../utils/formatters.js";

export default function ReportKpiGrid({ report }) {
  const { kpis } = report;

  return (
    <section
      className="tasks-report-kpis"
      aria-label="Monthly club performance summary"
    >
      <StatCard
        label={`Total points (${formatIstMonthLabel(report.month)})`}
        value={kpis.totalPointsAwarded}
        detail={`${
          kpis.pointsDelta >= 0 ? `+${kpis.pointsDelta}` : kpis.pointsDelta
        } pts vs ${formatIstMonthLabel(report.previousMonth)} (${kpis.previousMonthPoints} pts)`}
        icon={Award}
      />

      <StatCard
        label="Completed / period workload"
        value={`${kpis.completedCount} / ${kpis.assignmentsTotal}`}
        detail={`${kpis.tasksCreatedCount} task${
          kpis.tasksCreatedCount === 1 ? "" : "s"
        } created · ${kpis.pendingEvaluationCount} awaiting review`}
        icon={BarChart3}
      />

      <StatCard
        label="On-time submission rate"
        value={
          kpis.onTimeRatePercent !== null ? `${kpis.onTimeRatePercent}%` : "-"
        }
        detail={`${kpis.onTimeSubmissionsCount} on-time submissions in period`}
        icon={Clock}
      />

      <StatCard
        label="Late submissions"
        value={kpis.lateSubmissionsCount}
        danger={kpis.lateSubmissionsCount > 0}
        detail="Deliverables submitted after deadline"
        icon={AlertTriangle}
      />

      <StatCard
        label="Overdue & unsubmitted"
        value={kpis.overdueUnsubmittedCount}
        danger={kpis.overdueUnsubmittedCount > 0}
        detail="Open assignments past deadline in this month"
        icon={AlertTriangle}
      />

      <StatCard
        label="Average quality score"
        value={
          kpis.averageQualityPercent !== null
            ? `${kpis.averageQualityPercent}%`
            : "-"
        }
        detail="Awarded points divided by max possible points"
        icon={Award}
      />
    </section>
  );
}
