import React from "react";
import { Link } from "react-router-dom";

export default function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  iconSize = 16,
  to,
  attention = false,
  danger = false,
  className = "",
}) {
  const classes = [
    "member-stat-card",
    to ? "dashboard-stat" : "tasks-stat-card",
    attention ? "needs-attention" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const headerClass = to
    ? "member-stat-header dashboard-stat-title"
    : "member-stat-header tasks-stat-header";

  const content = (
    <>
      <span className={headerClass}>
        <span>{label}</span>
        {Icon && <Icon size={iconSize} aria-hidden="true" />}
      </span>
      <strong className={danger ? "is-danger" : undefined}>{value}</strong>
      {detail && <small>{detail}</small>}
    </>
  );

  if (to) {
    return (
      <Link className={classes} to={to}>
        {content}
      </Link>
    );
  }

  return <article className={classes}>{content}</article>;
}
