import React from "react";

export default function PanelHeading({ title, description, children }) {
  return (
    <div className="admin-panel-heading">
      <div>
        <h2>{title}</h2>
        {description && <p className="admin-muted">{description}</p>}
      </div>
      {children}
    </div>
  );
}
