import React from "react";
import ModalDialog from "../../../components/ModalDialog.jsx";
import LedgerItem from "../../components/LedgerItem.jsx";
import PointsPill from "../../components/PointsPill.jsx";
import {
  formatIstDateTime,
  formatIstMonthLabel,
} from "../../utils/formatters.js";

function formatSourceType(sourceType) {
  if (sourceType === "task_instant") return "Instant completion";
  if (sourceType === "task_evaluated") return "Evaluated completion";
  return "Leadership adjustment";
}

export default function PointsHistoryModal({
  open,
  onClose,
  loading,
  error,
  data,
  onRetry,
}) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Contribution point history"
      subtitle="Past monthly totals and individual point ledger entries."
      wide
    >
      {loading && <p className="tasks-muted">Loading point history…</p>}
      {error && (
        <div role="alert" className="member-load-error tasks-load-error">
          <strong>Point history could not be loaded</strong>
          <p>{error}</p>
          {onRetry && (
            <button type="button" onClick={onRetry}>
              Retry point history
            </button>
          )}
        </div>
      )}
      {!loading && data && (
        <div className="tasks-history-sections">
          <section>
            <h3>Past monthly totals</h3>
            {data.pastMonths.length === 0 ? (
              <p className="tasks-muted">
                No completed past months recorded yet. Your current month (
                {formatIstMonthLabel(data.currentMonth)}) points appear on your
                overview card.
              </p>
            ) : (
              <ul className="tasks-history-months">
                {data.pastMonths.map((m) => (
                  <li key={m.period_month} className="tasks-history-month">
                    <div>
                      <strong>{formatIstMonthLabel(m.period_month)}</strong>
                      <small className="tasks-muted">
                        {m.tasks_rewarded} rewarded task
                        {m.tasks_rewarded === 1 ? "" : "s"}
                        {m.adjustments_count > 0
                          ? ` · ${m.adjustments_count} adjustment${m.adjustments_count === 1 ? "" : "s"}`
                          : ""}
                      </small>
                    </div>
                    <PointsPill points={m.total_points} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h3>Recent ledger entries (all months)</h3>
            {data.recentEntries.length === 0 ? (
              <p className="tasks-muted">No point transactions recorded yet.</p>
            ) : (
              <ul className="tasks-ledger-list">
                {data.recentEntries.map((entry) => (
                  <LedgerItem
                    key={entry.id}
                    title={
                      entry.task_title || entry.note || "Point adjustment"
                    }
                    meta={`${formatIstMonthLabel(entry.period_month)} · ${formatSourceType(entry.source_type)} · ${formatIstDateTime(entry.created_at)}`}
                    note={entry.task_title && entry.note ? entry.note : null}
                    trailing={<PointsPill points={entry.points} signed />}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </ModalDialog>
  );
}
