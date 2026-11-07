import React from "react";
import { Archive, Edit3, Users } from "lucide-react";
import Badge from "../../../components/Badge.jsx";
import Button from "../../../components/Button.jsx";
import AllocationModeBadge from "../../components/AllocationModeBadge.jsx";
import TaskCard from "../../components/TaskCard.jsx";
import { formatIstDateTime } from "../../utils/formatters.js";

export default function ManagedTaskCard({
  task,
  busy,
  onViewAssignees,
  onEdit,
  onToggleArchive,
}) {
  const total = Number(task.total_assignees || 0);
  const completed = Number(task.completed_count || 0);
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <TaskCard
      badges={
        <>
          <AllocationModeBadge
            autoAwardPoints={task.auto_award_points}
            variant="policy"
          />
          <Badge priority={task.priority}>{task.priority} priority</Badge>
          {task.pending_evaluation_count > 0 && (
            <Badge tone="warning">
              {task.pending_evaluation_count} waiting review
            </Badge>
          )}
          {task.overdue_count > 0 && (
            <Badge tone="danger">{task.overdue_count} overdue</Badge>
          )}
          {task.archived_at && <Badge>Archived</Badge>}
        </>
      }
      pointsLabel={`Max ${task.max_points} pts`}
      title={task.title}
      meta={
        <>
          Deadline: <strong>{formatIstDateTime(task.deadline)}</strong> ·
          Created by <strong>{task.creator_name || task.creator_email}</strong>
        </>
      }
      description={task.description}
      footer={
        <>
          <Button onClick={() => onViewAssignees(task.id)}>
            <Users size={14} aria-hidden="true" />
            View assignees ({total})
          </Button>

          {task.can_manage && (
            <div className="tasks-badge-row">
              <Button onClick={() => onEdit(task)}>
                <Edit3 size={14} aria-hidden="true" />
                Edit / extend
              </Button>
              <Button
                variant="danger"
                disabled={busy}
                onClick={() => onToggleArchive(task)}
              >
                <Archive size={14} aria-hidden="true" />
                {task.archived_at ? "Restore" : "Archive"}
              </Button>
            </div>
          )}
        </>
      }
    >
      <div className="tasks-progress-track" aria-hidden="true">
        <div className="tasks-progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <small className="tasks-muted">
        {completed} of {total} completed ({pct}%)
        {task.late_count > 0
          ? ` · ${task.late_count} late submission${task.late_count === 1 ? "" : "s"}`
          : ""}
      </small>
    </TaskCard>
  );
}
