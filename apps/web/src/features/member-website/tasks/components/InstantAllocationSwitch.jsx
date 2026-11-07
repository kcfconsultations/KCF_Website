import React, { useId } from "react";

export default function InstantAllocationSwitch({
  checked,
  onChange,
  description,
}) {
  const baseId = useId();
  const inputId = `${baseId}-switch`;
  const descId = `${baseId}-desc`;

  return (
    <div className="tasks-switch-card">
      <div>
        <label htmlFor={inputId} style={{ margin: 0 }}>
          Instant point allocation
        </label>
        <span id={descId}>{description}</span>
      </div>
      <input
        id={inputId}
        type="checkbox"
        aria-describedby={descId}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </div>
  );
}
