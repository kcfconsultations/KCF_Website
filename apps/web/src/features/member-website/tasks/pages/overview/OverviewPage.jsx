import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  History,
  Sparkles,
  Zap,
} from "lucide-react";
import { api } from "../../../../shared/api/client.js";
import TaskModalDialog from "../../components/TaskModalDialog.jsx";
import {
  formatIstDateTime,
  formatIstMonthLabel,
  getDeadlineMeta,
  getStatusBadge,
} from "../../utils/formatters.js";

export default function OverviewPage({ workspace }) {
  const { meData, canAssign, refreshSummary } = workspace;
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historyData, setHistoryData] = useState(null);

  async function openHistory() {
    setHistoryOpen(true);
    setHistoryLoading(true);
    setHistoryError("");
    try {
      setHistoryData(await api("/tasks/me/points-history"));
    } catch (e) {
      setHistoryError(e.message);
    } finally {
      setHistoryLoading(false);
    }
  }

  if (!meData) {
    return (
      <div className="tasks-loading">
        <span className="tasks-loading-dot" /> Loading workspace overview…
      </div>
    );
  }

  const summary = meData.summary || {};
  const urgent = meData.urgentAssignments || [];

  return (
    <div className="tasks-overview">
      <section
        className="tasks-points-hero"
        aria-label="Current month contribution points"
      >
        <div className="tasks-points-hero-main">
          <p className="tasks-eyebrow">
            PERSONAL CONTRIBUTION ·{" "}
            {formatIstMonthLabel(meData.currentMonth).toUpperCase()}
          </p>
          <div className="tasks-points-value">
            <strong>{meData.currentMonthPoints}</strong>
            <span>pts this month</span>
          </div>
          <p className="tasks-muted">
            Points are private to your account and leadership, and are credited
            to the IST month in which your deliverable was submitted.
          </p>
        </div>
        <div className="tasks-points-hero-actions">
          <button
            type="button"
            className="tasks-secondary"
            onClick={openHistory}
          >
            <History size={15} aria-hidden="true" />
            Past months point history
          </button>
          <button type="button" onClick={() => void refreshSummary()}>
            Refresh
          </button>
        </div>
      </section>

      {canAssign && meData.pendingReviewsCount > 0 && (
        <div className="tasks-callout tasks-callout-info">
          <div>
            <strong>
              {meData.pendingReviewsCount} submission
              {meData.pendingReviewsCount === 1 ? "" : "s"} waiting in your
              evaluation queue
            </strong>
            <p>
              Review member deliverables to award quality-adjusted points or
              request revisions.
            </p>
          </div>
          <Link className="tasks-button-link tasks-primary" to="/tasks/reviews">
            Open evaluation queue <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      )}

      <section className="tasks-stats-grid" aria-label="Task summary metrics">
        <article className="tasks-stat-card">
          <div className="tasks-stat-header">
            <span>Action needed</span>
            <Clock size={16} aria-hidden="true" />
          </div>
          <strong>{summary.action_needed_count || 0}</strong>
          <small>
            {summary.revision_requested_count > 0
              ? `${summary.revision_requested_count} awaiting revision`
              : "Assigned tasks open for submission"}
          </small>
        </article>

        <article className="tasks-stat-card">
          <div className="tasks-stat-header">
            <span>Completed this month</span>
            <CheckCircle2 size={16} aria-hidden="true" />
          </div>
          <strong>{summary.completed_this_month_count || 0}</strong>
          <small>
            {summary.late_this_month_count > 0
              ? `${summary.late_this_month_count} submitted after deadline`
              : "All current-month submissions on time"}
          </small>
        </article>

        <article className="tasks-stat-card">
          <div className="tasks-stat-header">
            <span>Waiting for evaluation</span>
            <Award size={16} aria-hidden="true" />
          </div>
          <strong>{summary.waiting_evaluation_count || 0}</strong>
          <small>Submitted deliverables pending point review</small>
        </article>

        <article className="tasks-stat-card">
          <div className="tasks-stat-header">
            <span>Overdue right now</span>
            <AlertTriangle size={16} aria-hidden="true" />
          </div>
          <strong className={summary.overdue_count > 0 ? "is-danger" : ""}>
            {summary.overdue_count || 0}
          </strong>
          <small>Open tasks past their deadline</small>
        </article>
      </section>

      <section className="tasks-panel">
        <div className="tasks-panel-heading">
          <div>
            <h2>Priority & upcoming deliverables</h2>
            <p className="tasks-muted">
              Tasks assigned to you ordered by revision requests and nearest
              deadline.
            </p>
          </div>
          <Link className="tasks-button-link" to="/tasks/my-tasks">
            View all my tasks <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        {urgent.length === 0 ? (
          <div className="tasks-empty">
            <Sparkles size={24} aria-hidden="true" />
            <h3>You are all caught up</h3>
            <p>
              No pending tasks require your action right now. Check My tasks to
              review past submissions or waiting evaluations.
            </p>
          </div>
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
                      <span className={`tasks-badge tone-${statusMeta.tone}`}>
                        {statusMeta.label}
                      </span>
                      <span
                        className={`tasks-badge ${item.auto_award_points ? "tone-instant" : "tone-eval"}`}
                      >
                        {item.auto_award_points ? (
                          <>
                            <Zap size={12} aria-hidden="true" /> Instant ·{" "}
                            {item.max_points} pts
                          </>
                        ) : (
                          <>
                            <Award size={12} aria-hidden="true" /> Evaluatory ·
                            up to {item.max_points} pts
                          </>
                        )}
                      </span>
                      <span className={`tasks-badge tone-${deadlineMeta.tone}`}>
                        {deadlineMeta.label}
                      </span>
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
                  <Link
                    className="tasks-button-link tasks-primary"
                    to={`/tasks/my-tasks?focus=${encodeURIComponent(item.assignment_id)}`}
                  >
                    {item.status === "revision_requested"
                      ? "Resubmit"
                      : "Open & submit"}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <TaskModalDialog
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Contribution point history"
        subtitle="Past monthly totals and individual point ledger entries."
        wide
      >
        {historyLoading && <p className="tasks-muted">Loading point history…</p>}
        {historyError && (
          <p role="alert" className="tasks-error">
            {historyError}
          </p>
        )}
        {!historyLoading && historyData && (
          <div className="tasks-history-sections">
            <section>
              <h3>Past monthly totals</h3>
              {historyData.pastMonths.length === 0 ? (
                <p className="tasks-muted">
                  No completed past months recorded yet. Your current month (
                  {formatIstMonthLabel(historyData.currentMonth)}) points appear
                  on your overview card.
                </p>
              ) : (
                <ul className="tasks-history-months">
                  {historyData.pastMonths.map((m) => (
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
                      <span className="tasks-points-pill">
                        {m.total_points} pts
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h3>Recent ledger entries (all months)</h3>
              {historyData.recentEntries.length === 0 ? (
                <p className="tasks-muted">
                  No point transactions recorded yet.
                </p>
              ) : (
                <ul className="tasks-ledger-list">
                  {historyData.recentEntries.map((entry) => (
                    <li key={entry.id} className="tasks-ledger-item">
                      <div>
                        <strong>
                          {entry.task_title || entry.note || "Point adjustment"}
                        </strong>
                        <small className="tasks-muted">
                          {formatIstMonthLabel(entry.period_month)} ·{" "}
                          {entry.source_type === "task_instant"
                            ? "Instant completion"
                            : entry.source_type === "task_evaluated"
                              ? "Evaluated completion"
                              : "Leadership adjustment"}{" "}
                          · {formatIstDateTime(entry.created_at)}
                        </small>
                        {entry.task_title && entry.note && (
                          <p className="tasks-ledger-note">{entry.note}</p>
                        )}
                      </div>
                      <span
                        className={
                          "tasks-points-pill " +
                          (entry.points < 0 ? "is-negative" : "")
                        }
                      >
                        {entry.points > 0 ? `+${entry.points}` : entry.points}{" "}
                        pts
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </TaskModalDialog>
    </div>
  );
}
