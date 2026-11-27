import React from "react";

export default function FilterPills({
  label,
  options,
  value,
  onChange,
  className = "",
}) {
  return (
    <div
      className={`member-filter-pills ${className}`.trim()}
      role="group"
      aria-label={label}
    >
      {options.map(([optValue, optLabel]) => (
        <button
          key={optValue}
          type="button"
          aria-pressed={value === optValue}
          className={value === optValue ? "is-active" : ""}
          onClick={() => onChange(optValue)}
        >
          {optLabel}
        </button>
      ))}
    </div>
  );
}
