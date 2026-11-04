import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Award,
  BarChart3,
  Clock,
  Download,
  Eye,
  PlusCircle,
  Search,
} from "lucide-react";
import { api } from "../../../../shared/api/client.js";
import TaskModalDialog from "../../components/TaskModalDialog.jsx";
import {
  formatDurationCompact,
  formatIstDateTime,
  formatIstMonthLabel,
  getStatusBadge,
} from "../../utils/formatters.js";

export default function ReportsPage({ workspace }) {
  const tableHeadingId = useId();
  const tableRegionRef = useRef(null);
  const [selectedMonth, setSelectedMonth] = useState(
    () => workspace.meData?.currentMonth || "",
  );
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [memberSearch, setMemberSearch] = useState("");
  const [sortBy, setSortBy] = useState("points");

  // Drill-down modal state
  const [drillMember, setDrillMember] = useState(null);
  const [drillLoading, setDrillLoading] = useState(false);

  // Manual adjustment modal state
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustUserId, setAdjustUserId] = useState("");
  const [adjustPoints, setAdjustPoints] = useState(10);
  const [adjustMonth, setAdjustMonth] = useState("");
  const [adjustNote, setAdjustNote] = useState("");

  const loadReport = useCallback(
    async (monthParam) => {
      setLoading(true);
      try {
        const suffix = monthParam
          ? `?month=${encodeURIComponent(monthParam)}`
          : "";
        const data = await api(`/tasks/reports/monthly${suffix}`);
        setReport(data);
        if (!monthParam && data.month) {
          setSelectedMonth(data.month);
        }
      } catch (e) {
        workspace.setError(e.message);
      } finally {
        setLoading(false);
      }
    },
    [workspace],
  );

  useEffect(() => {
    void Promise.resolve().then(() => loadReport(selectedMonth));
  }, [loadReport, selectedMonth]);

  useEffect(() => {
    tableRegionRef.current?.setAttribute("tabindex", "0");
  }, [report]);

  const filteredMembers = useMemo(() => {
    if (!report?.members) return [];
    const q = memberSearch.trim().toLowerCase();
    const list = report.members.filter((m) => {
      if (!q) return true;
      return (
        (m.name || "").toLowerCase().includes(q) ||
        (m.email || "").toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === "late")
        return (
          b.lateSubmissionsCount - a.lateSubmissionsCount ||
          b.monthPoints - a.monthPoints
        );
      if (sortBy === "overdue")
        return b.overdueCount - a.overdueCount || b.monthPoints - a.monthPoints;
      if (sortBy === "ontime")
        return (b.onTimeRatePercent ?? -1) - (a.onTimeRatePercent ?? -1);
      if (sortBy === "name")
        return (a.name || a.email).localeCompare(b.name || b.email);
      return (
        b.monthPoints - a.monthPoints || b.completedCount - a.completedCount
      );
    });
    return list;
  }, [report, memberSearch, sortBy]);

  async function handleExportCsv() {
    const activeMonth = report?.month || selectedMonth;
    await workspace.run(
      async () => {
        const csvText = await api(
          `/tasks/reports/monthly/export${activeMonth ? `?month=${encodeURIComponent(activeMonth)}` : ""}`,
        );
        const blob = new Blob([csvText], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `kcf-performance-${activeMonth || "report"}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      },
      `Exported CSV report for ${formatIstMonthLabel(activeMonth)}`,
      false,
    );
  }

  async function openMemberDrilldown(userId) {
    const activeMonth = report?.month || selectedMonth;
    setDrillLoading(true);
    setDrillMember({
      member: { id: userId, name: "Loading…" },
      month: activeMonth,
      assignments: [],
      ledger: [],
    });
    try {
      setDrillMember(
        await api(
          `/tasks/reports/members/${encodeURIComponent(userId)}?month=${encodeURIComponent(activeMonth)}`,
        ),
      );
    } catch (e) {
      workspace.setError(e.message);
      setDrillMember(null);
    } finally {
      setDrillLoading(false);
    }
  }

  function openAdjustmentModal(defaultUserId = "") {
    const activeMonth = report?.month || selectedMonth;
    const firstMemberId = report?.members?.[0]?.userId || "";
    setAdjustUserId(defaultUserId || firstMemberId);
    setAdjustMonth(activeMonth);
    setAdjustPoints(10);
    setAdjustNote("");
    setAdjustOpen(true);
  }

  async function handleAdjustSubmit(event) {
    event.preventDefault();
    const numericPoints = Number(adjustPoints);
    if (!adjustUserId) {
      workspace.setError("Select a member for the point adjustment.");
      return;
    }
    if (!Number.isInteger(numericPoints) || numericPoints === 0) {
      workspace.setError(
        "Enter a non-zero whole number of points (positive for bonus, negative for deduction).",
      );
      return;
    }

    const saved = await workspace.run(
      async () => {
        const res = await api("/tasks/points/adjust", {
          method: "POST",
          body: JSON.stringify({
            userId: adjustUserId,
            points: numericPoints,
            periodMonth: adjustMonth,
            note: adjustNote.trim(),
          }),
        });
        await loadReport(selectedMonth);
        return res;
      },
      "Manual point adjustment recorded in ledger",
      true,
    );

    if (saved) setAdjustOpen(false);
  }

  const kpis = report?.kpis;
  const alerts = report?.alerts;

  return (
    <div className="tasks-reports">
      <div className="tasks-report-controls">
        <label>
          Report month (IST)
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          />
        </label>

        {report?.availableMonths?.length > 0 && (
          <label>
            Quick jump
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            >
              {report.availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatIstMonthLabel(m)} ({m})
                </option>
              ))}
            </select>
          </label>
        )}

        <div style={{ marginLeft: "auto" }} className="tasks-badge-row">
          <button
            type="button"
            className="tasks-secondary"
            onClick={() => openAdjustmentModal()}
          >
            <PlusCircle size={15} aria-hidden="true" />
            Adjust member points
          </button>

          <button
            type="button"
            className="tasks-primary"
            disabled={workspace.busy || loading}
            onClick={() => void handleExportCsv()}
          >
            <Download size={15} aria-hidden="true" />
            Export monthly CSV
          </button>
        </div>
      </div>

      {loading || !report ? (
        <div className="tasks-loading">
          <span className="tasks-loading-dot" /> Compiling monthly performance
          metrics…
        </div>
      ) : (
        <>
          <section
            className="tasks-report-kpis"
            aria-label="Monthly club performance summary"
          >
            <article className="tasks-stat-card">
              <div className="tasks-stat-header">
                <span>Total points ({formatIstMonthLabel(report.month)})</span>
                <Award size={16} aria-hidden="true" />
              </div>
              <strong>{kpis.totalPointsAwarded}</strong>
              <small>
                {kpis.pointsDelta >= 0
                  ? `+${kpis.pointsDelta}`
                  : kpis.pointsDelta}{" "}
                pts vs {formatIstMonthLabel(report.previousMonth)} (
                {kpis.previousMonthPoints} pts)
              </small>
            </article>

            <article className="tasks-stat-card">
              <div className="tasks-stat-header">
                <span>Completed / period workload</span>
                <BarChart3 size={16} aria-hidden="true" />
              </div>
              <strong>
                {kpis.completedCount} / {kpis.assignmentsTotal}
              </strong>
              <small>
                {kpis.tasksCreatedCount} task
                {kpis.tasksCreatedCount === 1 ? "" : "s"} created ·{" "}
                {kpis.pendingEvaluationCount} awaiting review
              </small>
            </article>

            <article className="tasks-stat-card">
              <div className="tasks-stat-header">
                <span>On-time submission rate</span>
                <Clock size={16} aria-hidden="true" />
              </div>
              <strong>
                {kpis.onTimeRatePercent !== null
                  ? `${kpis.onTimeRatePercent}%`
                  : "—"}
              </strong>
              <small>
                {kpis.onTimeSubmissionsCount} on-time submissions in period
              </small>
            </article>

            <article className="tasks-stat-card">
              <div className="tasks-stat-header">
                <span>Late submissions</span>
                <AlertTriangle size={16} aria-hidden="true" />
              </div>
              <strong
                className={kpis.lateSubmissionsCount > 0 ? "is-danger" : ""}
              >
                {kpis.lateSubmissionsCount}
              </strong>
              <small>Deliverables submitted after deadline</small>
            </article>

            <article className="tasks-stat-card">
              <div className="tasks-stat-header">
                <span>Overdue & unsubmitted</span>
                <AlertTriangle size={16} aria-hidden="true" />
              </div>
              <strong
                className={kpis.overdueUnsubmittedCount > 0 ? "is-danger" : ""}
              >
                {kpis.overdueUnsubmittedCount}
              </strong>
              <small>Open assignments past deadline in this month</small>
            </article>

            <article className="tasks-stat-card">
              <div className="tasks-stat-header">
                <span>Average quality score</span>
                <Award size={16} aria-hidden="true" />
              </div>
              <strong>
                {kpis.averageQualityPercent !== null
                  ? `${kpis.averageQualityPercent}%`
                  : "—"}
              </strong>
              <small>Awarded points divided by max possible points</small>
            </article>
          </section>

          {(alerts.membersNeedingAttention.length > 0 ||
            alerts.agingEvaluations.length > 0) && (
            <section
              className="tasks-alerts-grid"
              aria-label="Operational attention alerts"
            >
              <div className="tasks-panel">
                <h3>Members needing deadline follow-up</h3>
                {alerts.membersNeedingAttention.length === 0 ? (
                  <p className="tasks-muted tasks-small">
                    No overdue or repeated late submissions recorded for this
                    month.
                  </p>
                ) : (
                  <ul
                    className="tasks-ledger-list"
                    style={{ marginTop: "10px" }}
                  >
                    {alerts.membersNeedingAttention.map((m) => (
                      <li key={m.userId} className="tasks-ledger-item">
                        <div>
                          <strong>{m.name}</strong>
                          <small className="tasks-muted">
                            {m.overdueCount} overdue unsubmitted ·{" "}
                            {m.lateSubmissionsCount} late submitted
                          </small>
                        </div>
                        <button
                          type="button"
                          onClick={() => void openMemberDrilldown(m.userId)}
                        >
                          Inspect
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="tasks-panel">
                <div className="tasks-panel-heading" style={{ marginBottom: 8 }}>
                  <h3>Submissions waiting &gt; 48h for review</h3>
                  <Link className="tasks-button-link" to="/tasks/reviews">
                    Review queue
                  </Link>
                </div>
                {alerts.agingEvaluations.length === 0 ? (
                  <p className="tasks-muted tasks-small">
                    No evaluations have been waiting longer than 48 hours.
                  </p>
                ) : (
                  <ul className="tasks-ledger-list">
                    {alerts.agingEvaluations.map((ev) => (
                      <li key={ev.assignmentId} className="tasks-ledger-item">
                        <div>
                          <strong>{ev.title}</strong>
                          <small className="tasks-muted">
                            Submitted by {ev.assigneeName} · Waiting{" "}
                            {ev.waitingHours}h
                          </small>
                        </div>
                        <span className="tasks-badge tone-warning">
                          {ev.waitingHours}h
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}

          <section className="tasks-panel">
            <div className="tasks-panel-heading">
              <div>
                <h2 id={tableHeadingId}>
                  Member contribution & reliability breakdown
                </h2>
                <p className="tasks-muted">
                  Select Inspect on any member to audit their individual tasks,
                  late delays, and ledger entries for{" "}
                  {formatIstMonthLabel(report.month)}.
                </p>
              </div>
            </div>

            <div className="tasks-toolbar">
              <label className="tasks-search">
                <Search size={15} aria-hidden="true" />
                <span className="tasks-sr-only">Filter members</span>
                <input
                  type="search"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search member name, email, or role…"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                />
              </label>

              <label
                style={{
                  margin: 0,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                Sort by
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  style={{ width: "auto", marginTop: 0 }}
                >
                  <option value="points">Month points (high → low)</option>
                  <option value="late">Late submissions</option>
                  <option value="overdue">Overdue count</option>
                  <option value="ontime">On-time %</option>
                  <option value="name">Name (A → Z)</option>
                </select>
              </label>
            </div>

            <div
              ref={tableRegionRef}
              className="tasks-table-region"
              role="region"
              aria-labelledby={tableHeadingId}
            >
              <table className="tasks-report-table">
                <caption>
                  Monthly performance metrics for {filteredMembers.length}{" "}
                  active workspace member
                  {filteredMembers.length === 1 ? "" : "s"} in{" "}
                  {formatIstMonthLabel(report.month)} (Asia/Kolkata).
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Member</th>
                    <th scope="col">Role</th>
                    <th scope="col" className="num">
                      Month pts
                    </th>
                    <th scope="col" className="num">
                      Completed
                    </th>
                    <th scope="col" className="num">
                      On-time %
                    </th>
                    <th scope="col" className="num">
                      Late
                    </th>
                    <th scope="col" className="num">
                      Overdue
                    </th>
                    <th scope="col" className="num">
                      Quality %
                    </th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.map((m) => (
                    <tr key={m.userId}>
                      <th scope="row">
                        <div>{m.name || m.email}</div>
                        <small className="tasks-muted">{m.email}</small>
                      </th>
                      <td data-col="role">
                        <span className="tasks-badge tone-info">{m.role}</span>
                      </td>
                      <td data-col="points" className="num">
                        <strong>{m.monthPoints}</strong>
                        {m.manualAdjustments !== 0 && (
                          <small className="tasks-muted">
                            {" "}
                            ({m.manualAdjustments > 0 ? "+" : ""}
                            {m.manualAdjustments} adj)
                          </small>
                        )}
                      </td>
                      <td data-col="completed" className="num">
                        {m.completedCount} / {m.assignedCount}
                      </td>
                      <td data-col="ontime" className="num">
                        {m.onTimeRatePercent !== null
                          ? `${m.onTimeRatePercent}%`
                          : "—"}
                      </td>
                      <td data-col="late" className="num">
                        {m.lateSubmissionsCount}
                      </td>
                      <td data-col="overdue" className="num">
                        {m.overdueCount}
                      </td>
                      <td data-col="quality" className="num">
                        {m.qualityPercent !== null
                          ? `${m.qualityPercent}%`
                          : "—"}
                      </td>
                      <td aria-label="Member actions">
                        <div className="tasks-badge-row">
                          <button
                            type="button"
                            onClick={() => void openMemberDrilldown(m.userId)}
                          >
                            <Eye size={13} aria-hidden="true" />
                            Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => openAdjustmentModal(m.userId)}
                          >
                            Adjust
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <TaskModalDialog
        open={Boolean(drillMember)}
        onClose={() => setDrillMember(null)}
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
        {drillLoading ? (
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
                      return (
                        <li
                          key={a.assignment_id}
                          className="tasks-ledger-item"
                        >
                          <div>
                            <strong>{a.title}</strong>
                            <small className="tasks-muted">
                              Deadline {formatIstDateTime(a.deadline)}
                              {a.submitted_at
                                ? ` · Submitted ${formatIstDateTime(a.submitted_at)}`
                                : ""}
                              {a.is_late
                                ? ` · Late by ${formatDurationCompact(a.late_delay_seconds)}`
                                : ""}
                            </small>
                            {a.evaluation_feedback && (
                              <p className="tasks-ledger-note">
                                Feedback: {a.evaluation_feedback}
                              </p>
                            )}
                          </div>
                          <div className="tasks-badge-row">
                            <span className={`tasks-badge tone-${st.tone}`}>
                              {st.label}
                            </span>
                            <span className="tasks-points-pill">
                              {a.awarded_points !== null
                                ? `${a.awarded_points} / ${a.max_points} pts`
                                : `Max ${a.max_points} pts`}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <section>
                <h3>
                  Point ledger entries in{" "}
                  {formatIstMonthLabel(drillMember.month)} (
                  {drillMember.ledger.length})
                </h3>
                {drillMember.ledger.length === 0 ? (
                  <p className="tasks-muted">
                    No points recorded in this period.
                  </p>
                ) : (
                  <ul className="tasks-ledger-list">
                    {drillMember.ledger.map((l) => (
                      <li key={l.id} className="tasks-ledger-item">
                        <div>
                          <strong>
                            {l.task_title || l.note || "Adjustment"}
                          </strong>
                          <small className="tasks-muted">
                            {l.source_type} · Recorded{" "}
                            {formatIstDateTime(l.created_at)}
                            {l.actor_name ? ` by ${l.actor_name}` : ""}
                          </small>
                          {l.task_title && l.note && (
                            <p className="tasks-ledger-note">{l.note}</p>
                          )}
                        </div>
                        <span
                          className={
                            "tasks-points-pill " +
                            (l.points < 0 ? "is-negative" : "")
                          }
                        >
                          {l.points > 0 ? `+${l.points}` : l.points} pts
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )
        )}
      </TaskModalDialog>

      <TaskModalDialog
        open={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        title="Manual contribution point adjustment"
        subtitle="Record an audited bonus or deduction for events, workshops, or offline deliverables."
      >
        <form onSubmit={handleAdjustSubmit}>
          <label>
            Member
            <select
              required
              value={adjustUserId}
              onChange={(e) => setAdjustUserId(e.target.value)}
            >
              {(report?.members || []).map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.name || m.email} ({m.email} · {m.role})
                </option>
              ))}
            </select>
          </label>

          <div className="tasks-form-grid">
            <label>
              Period month (IST)
              <input
                type="month"
                required
                value={adjustMonth}
                onChange={(e) => setAdjustMonth(e.target.value)}
              />
            </label>

            <label>
              Points (+ bonus / - deduction)
              <input
                type="number"
                required
                min={-10000}
                max={10000}
                value={adjustPoints}
                onChange={(e) => setAdjustPoints(e.target.value)}
              />
            </label>
          </div>

          <label>
            Audit reason (visible in member ledger)
            <textarea
              required
              minLength={3}
              maxLength={1000}
              rows={3}
              value={adjustNote}
              onChange={(e) => setAdjustNote(e.target.value)}
              placeholder="e.g. Facilitated case prep workshop for first-year analysts"
            />
          </label>

          <div className="tasks-dialog-actions">
            <button type="button" onClick={() => setAdjustOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              className="tasks-primary"
              disabled={workspace.busy}
            >
              Save ledger adjustment
            </button>
          </div>
        </form>
      </TaskModalDialog>
    </div>
  );
}
