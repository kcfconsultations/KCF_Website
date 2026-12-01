import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Eye } from "lucide-react";
import Badge from "../../../components/Badge.jsx";
import Button from "../../../components/Button.jsx";
import SearchField from "../../../components/SearchField.jsx";
import { formatIstMonthLabel } from "../../utils/formatters.js";

export default function MemberReliabilityTable({
  month,
  members,
  onInspectMember,
  onAdjustMember,
}) {
  const tableHeadingId = useId();
  const sortSelectId = useId();
  const tableRegionRef = useRef(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [sortBy, setSortBy] = useState("points");

  useEffect(() => {
    tableRegionRef.current?.setAttribute("tabindex", "0");
  }, [members]);

  const filteredMembers = useMemo(() => {
    if (!members) return [];
    const q = memberSearch.trim().toLowerCase();
    const list = members.filter((m) => {
      if (!q) return true;
      return (
        (m.name || "").toLowerCase().includes(q) ||
        (m.email || "").toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === "late") {
        return (
          b.lateSubmissionsCount - a.lateSubmissionsCount ||
          b.monthPoints - a.monthPoints
        );
      }
      if (sortBy === "overdue") {
        return b.overdueCount - a.overdueCount || b.monthPoints - a.monthPoints;
      }
      if (sortBy === "ontime") {
        return (b.onTimeRatePercent ?? -1) - (a.onTimeRatePercent ?? -1);
      }
      if (sortBy === "name") {
        return (a.name || a.email).localeCompare(b.name || b.email);
      }
      return (
        b.monthPoints - a.monthPoints || b.completedCount - a.completedCount
      );
    });
    return list;
  }, [members, memberSearch, sortBy]);

  return (
    <section className="tasks-panel">
      <div className="tasks-panel-heading">
        <div>
          <h2 id={tableHeadingId}>
            Member contribution & reliability breakdown
          </h2>
          <p className="tasks-muted">
            Select Inspect on any member to audit their individual tasks, late
            delays, and ledger entries for {formatIstMonthLabel(month)}.
          </p>
        </div>
      </div>

      <div className="tasks-toolbar">
        <SearchField
          label="Filter members"
          placeholder="Search member name, email, or role…"
          value={memberSearch}
          onChange={setMemberSearch}
        />

        <label
          htmlFor={sortSelectId}
          style={{
            margin: 0,
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          Sort by
          <select
            id={sortSelectId}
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
            Monthly performance metrics for {filteredMembers.length} active
            workspace member{filteredMembers.length === 1 ? "" : "s"} in{" "}
            {formatIstMonthLabel(month)} (Asia/Kolkata).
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
            {filteredMembers.map((m) => {
              const memberLabel = m.name || m.email;
              return (
                <tr key={m.userId}>
                  <th scope="row">
                    <div>{memberLabel}</div>
                    <small className="tasks-muted">{m.email}</small>
                  </th>
                  <td data-col="role">
                    <Badge tone="info">{m.role}</Badge>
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
                      : "-"}
                  </td>
                  <td data-col="late" className="num">
                    {m.lateSubmissionsCount}
                  </td>
                  <td data-col="overdue" className="num">
                    {m.overdueCount}
                  </td>
                  <td data-col="quality" className="num">
                    {m.qualityPercent !== null ? `${m.qualityPercent}%` : "-"}
                  </td>
                  <td aria-label="Member actions">
                    <div className="tasks-badge-row">
                      <Button
                        size="sm"
                        aria-label={`Inspect ${memberLabel}`}
                        onClick={() => onInspectMember(m.userId)}
                      >
                        <Eye size={13} aria-hidden="true" />
                        Inspect
                      </Button>
                      <Button
                        size="sm"
                        aria-label={`Adjust ${memberLabel}`}
                        onClick={() => onAdjustMember(m.userId)}
                      >
                        Adjust
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
