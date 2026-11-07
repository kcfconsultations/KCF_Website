import React from "react";
import Badge from "../../../components/Badge.jsx";
import ModalDialog from "../../../components/ModalDialog.jsx";
import LedgerItem from "../../components/LedgerItem.jsx";
import PointsPill from "../../components/PointsPill.jsx";
import ProofLinkPills from "../../components/ProofLinkPills.jsx";
import { formatIstDateTime, getStatusBadge } from "../../utils/formatters.js";

export default function TaskAssigneesModal({ task, loading, onClose }) {
  return (
    <ModalDialog
      open={Boolean(task)}
      onClose={onClose}
      title={task?.title || "Task assignees"}
      subtitle={
        task?.deadline
          ? `Deadline: ${formatIstDateTime(task.deadline)} · Max ${task.max_points} pts`
          : undefined
      }
      wide
    >
      {loading ? (
        <p className="tasks-muted">Loading assignee progress…</p>
      ) : task?.assignments?.length ? (
        <ul className="tasks-ledger-list">
          {task.assignments.map((a) => {
            const st = getStatusBadge(a.status, a.is_late, a.late_fallback);
            return (
              <LedgerItem
                key={a.assignment_id}
                title={a.assignee_name || a.assignee_email}
                meta={`${a.assignee_email} · ${a.assignee_role}${a.submitted_at ? ` · Submitted ${formatIstDateTime(a.submitted_at)}` : ""}`}
                note={a.submission_note}
                trailing={
                  <div className="tasks-badge-row">
                    <Badge tone={st.tone}>{st.label}</Badge>
                    {a.awarded_points !== null &&
                      a.awarded_points !== undefined && (
                        <PointsPill points={a.awarded_points} />
                      )}
                  </div>
                }
              >
                <ProofLinkPills links={a.submission_links} iconSize={11} />
              </LedgerItem>
            );
          })}
        </ul>
      ) : (
        <p className="tasks-muted">No assignees recorded for this task.</p>
      )}
    </ModalDialog>
  );
}
