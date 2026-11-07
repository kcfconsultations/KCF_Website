import React, { useMemo } from "react";
import Badge from "../../components/Badge.jsx";
import SearchField from "../../components/SearchField.jsx";

export default function AssigneePicker({
  assignees,
  selectedIds,
  onToggle,
  searchable = false,
  filterValue = "",
  onFilterChange,
  ariaLabel = "Members selection list",
}) {
  const filteredAssignees = useMemo(() => {
    if (!searchable) return assignees;
    const q = filterValue.trim().toLowerCase();
    if (!q) return assignees;
    return assignees.filter(
      (a) =>
        (a.name || "").toLowerCase().includes(q) ||
        (a.email || "").toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q),
    );
  }, [assignees, filterValue, searchable]);

  return (
    <div className="tasks-assignee-picker">
      {searchable && (
        <SearchField
          className="tasks-assignee-search"
          label="Filter members"
          placeholder="Filter members by name, email, or role…"
          value={filterValue}
          onChange={onFilterChange}
        />
      )}

      <div className="tasks-assignee-list" role="group" aria-label={ariaLabel}>
        {filteredAssignees.length === 0 ? (
          <p
            className="tasks-muted tasks-small"
            style={{ padding: "12px", gridColumn: "1 / -1", margin: 0 }}
          >
            {searchable && filterValue
              ? `No members match “${filterValue}”`
              : "No workspace members available."}
          </p>
        ) : (
          filteredAssignees.map((member) => {
            const isSelected = selectedIds.includes(member.id);
            return (
              <label
                key={member.id}
                className={`tasks-assignee-option${isSelected ? " is-selected" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggle(member.id)}
                />
                <span className="tasks-assignee-meta">
                  <strong className="tasks-assignee-name">
                    {member.name || member.email}
                  </strong>
                  {member.name && (
                    <small className="tasks-assignee-email">
                      {member.email}
                    </small>
                  )}
                </span>
                <Badge className="tasks-assignee-role">{member.role}</Badge>
              </label>
            );
          })
        )}
      </div>
    </div>
  );
}
