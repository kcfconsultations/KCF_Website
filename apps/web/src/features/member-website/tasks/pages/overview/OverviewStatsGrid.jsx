import React from "react";
import { AlertTriangle, Award, CheckCircle2, Clock } from "lucide-react";
import StatCard from "../../../components/StatCard.jsx";

export default function OverviewStatsGrid({ summary }) {
  return (
    <section className="tasks-stats-grid" aria-label="Task summary metrics">
      <StatCard
        label="Action needed"
        value={summary.action_needed_count || 0}
        detail={
          summary.revision_requested_count > 0
            ? `${summary.revision_requested_count} awaiting revision`
            : "Assigned tasks open for submission"
        }
        icon={Clock}
      />
      <StatCard
        label="Completed this month"
        value={summary.completed_this_month_count || 0}
        detail={
          summary.late_this_month_count > 0
            ? `${summary.late_this_month_count} submitted after deadline`
            : "All current-month submissions on time"
        }
        icon={CheckCircle2}
      />
      <StatCard
        label="Waiting for evaluation"
        value={summary.waiting_evaluation_count || 0}
        detail="Submitted deliverables pending point review"
        icon={Award}
      />
      <StatCard
        label="Overdue right now"
        value={summary.overdue_count || 0}
        detail="Open tasks past their deadline"
        icon={AlertTriangle}
        danger={summary.overdue_count > 0}
      />
    </section>
  );
}
