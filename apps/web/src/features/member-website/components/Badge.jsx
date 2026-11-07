import React from "react";

export default function Badge({
  status,
  tone,
  priority,
  className = "",
  children,
}) {
  const classes = ["member-badge"];
  if (status) classes.push(`badge-${status}`);
  if (tone && tone !== "neutral") classes.push(`tone-${tone}`);
  if (priority) classes.push(`priority-${priority}`);
  if (className) classes.push(className);

  return <span className={classes.join(" ")}>{children}</span>;
}
