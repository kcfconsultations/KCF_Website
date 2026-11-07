import React from "react";
import Badge from "../../../components/Badge.jsx";
import Button from "../../../components/Button.jsx";
import RedirectLink from "../../../components/RedirectLink.jsx";
import LedgerItem from "../../components/LedgerItem.jsx";

export default function ReportAlertsSection({ alerts, onInspectMember }) {
  if (
    !alerts ||
    (alerts.membersNeedingAttention.length === 0 &&
      alerts.agingEvaluations.length === 0)
  ) {
    return null;
  }

  return (
    <section
      className="tasks-alerts-grid"
      aria-label="Operational attention alerts"
    >
      <div className="tasks-panel">
        <h3>Members needing deadline follow-up</h3>
        {alerts.membersNeedingAttention.length === 0 ? (
          <p className="tasks-muted tasks-small">
            No overdue or repeated late submissions recorded for this month.
          </p>
        ) : (
          <ul className="tasks-ledger-list" style={{ marginTop: "10px" }}>
            {alerts.membersNeedingAttention.map((m) => (
              <LedgerItem
                key={m.userId}
                title={m.name}
                meta={`${m.overdueCount} overdue unsubmitted · ${m.lateSubmissionsCount} late submitted`}
                trailing={
                  <Button
                    size="sm"
                    aria-label={`Inspect ${m.name}`}
                    onClick={() => onInspectMember(m.userId)}
                  >
                    Inspect
                  </Button>
                }
              />
            ))}
          </ul>
        )}
      </div>

      <div className="tasks-panel">
        <div className="tasks-panel-heading" style={{ marginBottom: 8 }}>
          <h3>Submissions waiting &gt; 48h for review</h3>
          <RedirectLink to="/tasks/reviews" variant="accent">
            Review queue
          </RedirectLink>
        </div>
        {alerts.agingEvaluations.length === 0 ? (
          <p className="tasks-muted tasks-small">
            No evaluations have been waiting longer than 48 hours.
          </p>
        ) : (
          <ul className="tasks-ledger-list">
            {alerts.agingEvaluations.map((ev) => (
              <LedgerItem
                key={ev.assignmentId}
                title={ev.title}
                meta={`Submitted by ${ev.assigneeName} · Waiting ${ev.waitingHours}h`}
                trailing={<Badge tone="warning">{ev.waitingHours}h</Badge>}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
