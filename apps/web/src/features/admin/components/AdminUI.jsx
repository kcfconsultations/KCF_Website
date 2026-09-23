import React from "react";
import { Search, Inbox } from "lucide-react";

export function Badge({ children, status = "" }) {
  return <span className={`admin-badge badge-${status}`}>{children}</span>;
}
export function EmptyState({ title, children }) {
  return (
    <div className="admin-empty">
      <Inbox size={24} aria-hidden="true" />
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
export function SearchField({
  value,
  onChange,
  label = "Search",
  placeholder,
}) {
  return (
    <label className="admin-search">
      <Search size={17} aria-hidden="true" />
      <span className="admin-sr-only">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || label}
      />
    </label>
  );
}
export function PanelHeading({ title, description, children }) {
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
