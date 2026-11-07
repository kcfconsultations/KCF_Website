import React from "react";

export default function KeyValueList({ items }) {
  return (
    <dl className="dashboard-settings">
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
