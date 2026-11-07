import React from "react";

export default function PanelHeading({
  title,
  description,
  className = "",
  children,
}) {
  return (
    <div className={`member-panel-heading ${className}`.trim()}>
      <div>
        <h2>{title}</h2>
        {description && <p className="member-muted">{description}</p>}
      </div>
      {children}
    </div>
  );
}
