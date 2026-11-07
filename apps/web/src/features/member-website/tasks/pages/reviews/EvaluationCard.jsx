import React, { useId, useState } from "react";
import { CheckCircle2, RotateCcw } from "lucide-react";
import Badge from "../../../components/Badge.jsx";
import Button from "../../../components/Button.jsx";
import SubmissionPreview from "../../components/SubmissionPreview.jsx";
import TaskCard from "../../components/TaskCard.jsx";
import {
  formatDurationCompact,
  formatIstDateTime,
} from "../../utils/formatters.js";

const PRESET_RATIOS = [
  [1, "100%"],
  [0.75, "75%"],
  [0.5, "50%"],
  [0, "0 pts"],
];

export default function EvaluationCard({
  item,
  busy,
  onApprove,
  onRequestRevision,
}) {
  const pointsId = useId();
  const feedbackId = useId();
  const [points, setPoints] = useState(() => item.max_points);
  const [feedback, setFeedback] = useState(
    () => item.evaluation_feedback || "",
  );

  return (
    <TaskCard
      badges={
        <>
          <Badge tone="info">
            {item.assignee_name || item.assignee_email}
          </Badge>
          {item.is_late ? (
            <Badge tone="danger">
              Late by {formatDurationCompact(item.late_delay_seconds)}
            </Badge>
          ) : (
            <Badge tone="success">Submitted on time</Badge>
          )}
          {item.late_fallback && (
            <Badge tone="warning">Auto-routed from Instant mode (late)</Badge>
          )}
        </>
      }
      pointsLabel={`Max ${item.max_points} pts`}
      title={item.title}
      meta={
        <>
          Submitted by{" "}
          <strong>
            {item.assignee_name || "Member"} ({item.assignee_email})
          </strong>{" "}
          on <strong>{formatIstDateTime(item.submitted_at)}</strong> · Deadline
          was <strong>{formatIstDateTime(item.deadline)}</strong>
        </>
      }
      description={item.description}
    >
      <SubmissionPreview
        heading="Member submission notes"
        note={item.submission_note}
        emptyNote="No written note provided."
        links={item.submission_links}
      />

      <div className="tasks-grade-box">
        <div className="tasks-grade-controls">
          <label htmlFor={pointsId}>
            Points to allocate (0 – {item.max_points})
            <input
              id={pointsId}
              type="number"
              min={0}
              max={item.max_points}
              value={points}
              onChange={(e) => setPoints(e.target.value)}
            />
          </label>
          <div
            className="tasks-preset-pills"
            role="group"
            aria-label="Quick point presets"
          >
            {PRESET_RATIOS.map(([ratio, label]) => {
              const target = Math.round(item.max_points * ratio);
              return (
                <Button key={label} onClick={() => setPoints(target)}>
                  {ratio === 0 ? label : `${label} (${target})`}
                </Button>
              );
            })}
          </div>
        </div>

        <label htmlFor={feedbackId}>
          Evaluator feedback / revision instructions
          <textarea
            id={feedbackId}
            rows={3}
            maxLength={4000}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Share constructive feedback on quality, or specify what needs revision…"
          />
        </label>

        <div className="tasks-card-footer" style={{ marginTop: "8px" }}>
          <Button
            variant="danger"
            disabled={busy}
            onClick={() => onRequestRevision(item.assignment_id, feedback)}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Request revision
          </Button>

          <Button
            variant="primary"
            disabled={busy}
            onClick={() =>
              onApprove(item.assignment_id, Number(points), feedback)
            }
          >
            <CheckCircle2 size={14} aria-hidden="true" />
            Approve & allocate {points} pts
          </Button>
        </div>
      </div>
    </TaskCard>
  );
}
