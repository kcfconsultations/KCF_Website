import React from "react";
import { Send } from "lucide-react";
import Badge from "../../../components/Badge.jsx";
import Button from "../../../components/Button.jsx";
import AllocationModeBadge from "../../components/AllocationModeBadge.jsx";
import SubmissionPreview from "../../components/SubmissionPreview.jsx";
import TaskCard from "../../components/TaskCard.jsx";
import {
  formatIstDateTime,
  getDeadlineMeta,
  getStatusBadge,
} from "../../utils/formatters.js";

export default function AssignmentCard({ item, onOpenSubmit }) {
  const deadlineMeta = getDeadlineMeta(
    item.deadline,
    item.status,
    item.is_late,
  );
  const isOverdueOpen =
    (item.status === "assigned" || item.status === "revision_requested") &&
    deadlineMeta.tone === "danger";
  const statusMeta = getStatusBadge(
    item.status,
    isOverdueOpen,
    item.late_fallback,
  );
  const canSubmit =
    !item.archived_at &&
    (item.status === "assigned" || item.status === "revision_requested");
  const submissionLinks = Array.isArray(item.submission_links)
    ? item.submission_links
    : [];

  return (
    <TaskCard
      badges={
        <>
          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
          <AllocationModeBadge
            autoAwardPoints={item.auto_award_points}
            variant="job"
          />
          <Badge priority={item.priority}>{item.priority} priority</Badge>
          <Badge tone={deadlineMeta.tone}>{deadlineMeta.label}</Badge>
        </>
      }
      pointsLabel={
        item.status === "completed"
          ? `${item.awarded_points} / ${item.max_points} pts awarded`
          : `Max ${item.max_points} pts`
      }
      title={item.title}
      meta={
        <>
          Deadline: <strong>{formatIstDateTime(item.deadline)}</strong> ·
          Assigned by{" "}
          <strong>{item.assigner_name || item.assigner_email}</strong>
        </>
      }
      description={item.description}
      footer={
        canSubmit ? (
          <>
            <span className="tasks-muted tasks-small">
              {item.auto_award_points
                ? isOverdueOpen
                  ? "Deadline passed: submitting now will route to evaluator review."
                  : `Instant mode: completing before deadline awards ${item.max_points} pts immediately.`
                : `Evaluatory mode: coordinator grades quality from 0 to ${item.max_points} pts.`}
            </span>
            <Button variant="primary" onClick={() => onOpenSubmit(item)}>
              <Send size={14} aria-hidden="true" />
              {item.status === "revision_requested"
                ? "Submit revised work"
                : "Mark complete & submit"}
            </Button>
          </>
        ) : null
      }
    >
      {item.evaluation_feedback && (
        <div
          className={
            "tasks-feedback-box" +
            (item.status === "revision_requested" ? " is-revision" : "")
          }
        >
          <strong>
            {item.status === "revision_requested"
              ? "Revision requested by evaluator:"
              : `Evaluator feedback${item.evaluator_name ? ` (${item.evaluator_name})` : ""}:`}
          </strong>
          <p>{item.evaluation_feedback}</p>
        </div>
      )}

      {(item.submitted_at || submissionLinks.length > 0) && (
        <SubmissionPreview
          meta={`Submitted ${formatIstDateTime(item.submitted_at)}${item.is_late ? " (Late)" : " (On time)"}`}
          note={item.submission_note}
          links={submissionLinks}
        />
      )}
    </TaskCard>
  );
}
