import React from "react";
import { FilePenLine, Inbox, Image, Layers } from "lucide-react";
import StatCard from "../../../components/StatCard.jsx";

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
      to: "/admin/content",
      icon: Image,
    },
  ];

  return (
    <div className="dashboard-stats" aria-label="Workspace totals">
      {stats.map(({ label, value, detail, to, icon, attention }) => (
        <StatCard
          key={label}
          label={label}
          value={value}
          detail={detail}
          to={to}
          icon={icon}
          iconSize={19}
          attention={attention}
        />
      ))}
    </div>
  );
}
