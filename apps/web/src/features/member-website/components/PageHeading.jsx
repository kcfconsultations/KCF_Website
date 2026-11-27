import React from "react";
import Badge from "./Badge.jsx";

export default function PageHeading({
  eyebrow,
  title,
  description,
  badge,
  badgeTone,
  badgeStatus,
  children,
}) {
  return (
    <div className="member-page-heading">
      <div>
        {eyebrow && <p className="member-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {badge && (
        <Badge tone={badgeTone} status={badgeStatus}>
          {badge}
        </Badge>
      )}
      {children}
    </div>
  );
}
