import React from "react";

export default function TaskCard({
  badges,
  pointsLabel,
  title,
  meta,
  description,
  footer,
  footerStyle,
  children,
}) {
  return (
    <li className="tasks-card">
      <div className="tasks-card-top">
        <div className="tasks-badge-row">{badges}</div>
        {pointsLabel && (
          <div className="tasks-points-box">
            <strong>{pointsLabel}</strong>
          </div>
        )}
      </div>

      <h2>{title}</h2>
      {meta && <p className="tasks-card-meta">{meta}</p>}
      {description && <p className="tasks-description">{description}</p>}

      {children}

      {footer && (
        <div className="tasks-card-footer" style={footerStyle}>
          {footer}
        </div>
      )}
    </li>
  );
}
