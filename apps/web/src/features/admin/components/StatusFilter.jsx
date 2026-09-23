import React from "react";
import { readable } from "../lib/format.js";

export default function StatusFilter({
  value,
  onChange,
  options,
  label = "Filter by status",
}) {
  return (
    <label className="admin-filter">
      <span className="admin-sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="all">All statuses</option>
        {options.map((status) => (
          <option key={status} value={status}>
            {readable(status)}
          </option>
        ))}
      </select>
    </label>
  );
}
