import React from "react";
import { Link } from "react-router-dom";
import { FilePenLine, Inbox, Image, Layers } from "lucide-react";

export default function DashboardStats({ data }) {
  const drafts = data.counts.reduce((total, row) => total + row.drafts, 0);
  const published = data.counts.reduce(
    (total, row) => total + row.published,
    0,
  );
  const stats = [
    {
      label: "New inquiries",
      value: data.inquiries,
      detail: "Messages awaiting a first review",
      to: "/admin/inquiries",
      icon: Inbox,
      attention: data.inquiries > 0,
    },
    {
      label: "Saved drafts",
      value: drafts,
      detail: "Latest revisions not yet published",
      to: "/admin/content",
      icon: FilePenLine,
      attention: drafts > 0,
    },
    {
      label: "Published records",
      value: published,
      detail: "Managed content and site settings",
      to: "/admin/content",
      icon: Layers,
    },
    {
      label: "Ready images",
      value: data.media.ready,
      detail: `${data.media.pending} uploads pending`,
      to: "/admin/media",
      icon: Image,
    },
  ];

  return (
    <div className="dashboard-stats" aria-label="Workspace totals">
      {stats.map(({ label, value, detail, to, icon: Icon, attention }) => (
        <Link
          className={`dashboard-stat${attention ? " needs-attention" : ""}`}
          to={to}
          key={label}
        >
          <span className="dashboard-stat-title">
            {label}
            <Icon size={19} aria-hidden="true" />
          </span>
          <strong>{value}</strong>
          <small>{detail}</small>
        </Link>
      ))}
    </div>
  );
}
