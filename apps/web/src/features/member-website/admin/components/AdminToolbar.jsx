import React from "react";

export default function AdminToolbar({
  children,
  countLabel,
  countBelow = false,
  actions,
}) {
  return (
    <>
      <div className="admin-toolbar">
        {children}
        {!countBelow && countLabel && (
          <span className="admin-muted">{countLabel}</span>
        )}
        {actions}
      </div>
      {countBelow && countLabel && (
        <p className="admin-result-count">{countLabel}</p>
      )}
    </>
  );
}
