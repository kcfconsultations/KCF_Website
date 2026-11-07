import DeliveriesPanel from "./DeliveriesPanel.jsx";
import MediaChecklistPanel from "./MediaChecklistPanel.jsx";
import PublishedSettingsPanel from "./PublishedSettingsPanel.jsx";
import QuickActionsPanel from "./QuickActionsPanel.jsx";
import RecentPublicationsPanel from "./RecentPublicationsPanel.jsx";
import CollectionsPanel from "./CollectionsPanel.jsx";
import DraftsPanel from "./DraftsPanel.jsx";
import DashboardStats from "./DashboardStats.jsx";
import DashboardIntro from "./DashboardIntro.jsx";
import React from "react";

export default function DashboardPage({ data, isOwner, busy, onRefresh }) {
  const drafts = data.counts.reduce((total, row) => total + row.drafts, 0);
  const jobs = Object.fromEntries(
    data.jobs.map((job) => [job.status, job.count]),
  );
  return (
    <div className="admin-dashboard">
      <DashboardIntro data={data} busy={busy} onRefresh={onRefresh} />

      <DashboardStats data={data} />

      <div className="dashboard-columns">
        <div>
          <DraftsPanel data={data} drafts={drafts} isOwner={isOwner} />

          <CollectionsPanel data={data} />

          <RecentPublicationsPanel data={data} isOwner={isOwner} />
        </div>

        <div>
          <QuickActionsPanel isOwner={isOwner} />
          <PublishedSettingsPanel data={data} isOwner={isOwner} />
          <MediaChecklistPanel data={data} />
          {isOwner && <DeliveriesPanel jobs={jobs} />}
        </div>
      </div>
    </div>
  );
}
