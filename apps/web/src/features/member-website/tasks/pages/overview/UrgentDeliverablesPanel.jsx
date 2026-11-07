import React from "react";
import { Sparkles } from "lucide-react";
import Badge from "../../../components/Badge.jsx";
import { ButtonLink } from "../../../components/Button.jsx";
import EmptyState from "../../../components/EmptyState.jsx";
import PanelHeading from "../../../components/PanelHeading.jsx";
import RedirectLink from "../../../components/RedirectLink.jsx";
import AllocationModeBadge from "../../components/AllocationModeBadge.jsx";
import {
  formatIstDateTime,
  getDeadlineMeta,
  getStatusBadge,
} from "../../utils/formatters.js";

export default function UrgentDeliverablesPanel({ urgent }) {
  return (
    <section className="tasks-panel">
      <PanelHeading
        title="Priority & upcoming deliverables"
        description="Tasks assigned to you ordered by revision requests and nearest deadline."
      >
        <RedirectLink to="/tasks/my-tasks" variant="accent">
          View all my tasks
        </RedirectLink>
      </PanelHeading>

      {urgent.length === 0 ? (
        <EmptyState icon={Sparkles} title="You are all caught up">
          No pending tasks require your action right now. Check My tasks to
          review past submissions or waiting evaluations.
        </EmptyState>
      ) : (
        <ul className="tasks-urgent-list">
          {urgent.map((item) => {
            const deadlineMeta = getDeadlineMeta(item.deadline, item.status);
            const statusMeta = getStatusBadge(
              item.status,
              deadlineMeta.tone === "danger",
            );
            return (
              <li key={item.assignment_id} className="tasks-urgent-item">
                <div className="tasks-urgent-main">
                  <div className="tasks-badge-row">
                    <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    <AllocationModeBadge
                      autoAwardPoints={item.auto_award_points}
                      maxPoints={item.max_points}
                      variant="compact"
                    />
                    <Badge tone={deadlineMeta.tone}>{deadlineMeta.label}</Badge>
                  </div>
                  <h3>{item.title}</h3>
                  <small className="tasks-muted">
                    Due {formatIstDateTime(item.deadline)} · Assigned by{" "}
                    {item.assigner_name || "Coordinator"}
                  </small>
                  {item.status === "revision_requested" &&
                    item.evaluation_feedback && (
                      <p className="tasks-feedback-inline">
                        <strong>Revision note:</strong>{" "}
                        {item.evaluation_feedback}
                      </p>
                    )}
                </div>
                <ButtonLink
                  variant="primary"
                  to={`/tasks/my-tasks?focus=${encodeURIComponent(item.assignment_id)}`}
                >
                  {item.status === "revision_requested"
                    ? "Resubmit"
                    : "Open & submit"}
                </ButtonLink>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
