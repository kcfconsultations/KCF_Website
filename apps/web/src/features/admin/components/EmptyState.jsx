import React from "react";
import { Inbox } from "lucide-react";

export default function EmptyState({ title, children }) {
  return (
    <div className="admin-empty">
      <Inbox size={24} aria-hidden="true" />
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
