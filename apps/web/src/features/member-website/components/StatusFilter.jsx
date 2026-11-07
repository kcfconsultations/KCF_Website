import React from "react";

const defaultFormat = (value = "") =>
  String(value)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[-_]/g, " ")
    .replace(/^./, (c) => c.toUpperCase());

export default function StatusFilter({
  label = "Filter by status",
  allLabel = "All statuses",
  value,
  onChange,
  options,
  formatOption = defaultFormat,
}) {
  return (
    <label className="member-filter admin-filter">
      <span className="member-sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="all">{allLabel}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {formatOption(option)}
          </option>
        ))}
      </select>
    </label>
  );
}
