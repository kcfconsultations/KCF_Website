import React from "react";
import Badge from "../../../components/Badge.jsx";
import ModalDialog from "../../../components/ModalDialog.jsx";
import LedgerItem from "../../components/LedgerItem.jsx";
import PointsPill from "../../components/PointsPill.jsx";
import {
  formatDurationCompact,
  formatIstDateTime,
  formatIstMonthLabel,
  getStatusBadge,
} from "../../utils/formatters.js";

export default function MemberDrilldownModal({
  drillMember,
  loading,
  onClose,
}) {
  return (
    <ModalDialog
      open={Boolean(drillMember)}
      onClose={onClose}
      title={
        drillMember?.member?.name ||
        drillMember?.member?.email ||
        "Member detail"
      }
      subtitle={
        drillMember
          ? `${formatIstMonthLabel(drillMember.month)} · ${drillMember.monthPoints ?? 0} total points`
          : undefined
      }
      wide
    >
      {loading ? (
        <p className="tasks-muted">Loading member monthly audit…</p>
      ) : (
        drillMember && (
          <div className="tasks-history-sections">
            <section>
              <h3>
                Assignments in {formatIstMonthLabel(drillMember.month)} (
                {drillMember.assignments.length})
              </h3>
              {drillMember.assignments.length === 0 ? (
                <p className="tasks-muted">
                  No task assignments in this month.
                </p>
              ) : (
                <ul className="tasks-ledger-list">
                  {drillMember.assignments.map((a) => {
                    const st = getStatusBadge(
                      a.status,
                      a.is_late,
                      a.late_fallback,
                    );
                    const meta = [
                      `Deadline ${formatIstDateTime(a.deadline)}`,
                      a.submitted_at
                        ? `Submitted ${formatIstDateTime(a.submitted_at)}`
                        : null,
                      a.is_late
                        ? `Late by ${formatDurationCompact(a.late_delay_seconds)}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ");

                    return (
                      <LedgerItem
                        key={a.assignment_id}
                        title={a.title}
                        meta={meta}
                        note={
                          a.evaluation_feedback
                            ? `Feedback: ${a.evaluation_feedback}`
                            : null
                        }
                        trailing={
                          <div className="tasks-badge-row">
                            <Badge tone={st.tone}>{st.label}</Badge>
                            <PointsPill
                              label={
                                a.awarded_points !== null
                                  ? `${a.awarded_points} / ${a.max_points} pts`
                                  : `Max ${a.max_points} pts`
                              }
                            />
                          </div>
                        }
                      />
                    );
                  })}
                </ul>
              )}
            </section>

            <section>
              <h3>
                Point ledger entries in {formatIstMonthLabel(drillMember.month)}{" "}
                ({drillMember.ledger.length})
              </h3>
              {drillMember.ledger.length === 0 ? (
                <p className="tasks-muted">No points recorded in this period.</p>
              ) : (
                <ul className="tasks-ledger-list">
                  {drillMember.ledger.map((l) => (
                    <LedgerItem
                      key={l.id}
                      title={l.task_title || l.note || "Adjustment"}
                      meta={`${l.source_type} · Recorded ${formatIstDateTime(
                        l.created_at,
                      )}${l.actor_name ? ` by ${l.actor_name}` : ""}`}
                      note={l.task_title && l.note ? l.note : null}
                      trailing={<PointsPill points={l.points} signed />}
                    />
                  ))}
                </ul>
              )}
            </section>
          </div>
        )
      )}
    </ModalDialog>
  );
}
