import React from "react";

export default function PointsPill({ points = 0, label, signed = false }) {
  const numeric = Number(points);
  const resolvedLabel =
    label ?? `${signed && numeric > 0 ? `+${numeric}` : numeric} pts`;

  return (
    <span className={`tasks-points-pill${numeric < 0 ? " is-negative" : ""}`}>
      {resolvedLabel}
    </span>
  );
}
