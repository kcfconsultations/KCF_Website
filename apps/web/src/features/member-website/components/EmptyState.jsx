import React from "react";
import { Inbox } from "lucide-react";

export default function EmptyState({
  icon: Icon = Inbox,
  title,
  headingLevel: Heading = "h3",
  action = null,
  className = "",
  children,
}) {
  return (
    <div className={`member-empty ${className}`.trim()}>
      {Icon && <Icon size={26} aria-hidden="true" />}
      <Heading>{title}</Heading>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
