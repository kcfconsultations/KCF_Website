import DeliveriesPanel from "../dashboard/DeliveriesPanel.jsx";
import MediaChecklistPanel from "../dashboard/MediaChecklistPanel.jsx";
import PublishedSettingsPanel from "../dashboard/PublishedSettingsPanel.jsx";
import QuickActionsPanel from "../dashboard/QuickActionsPanel.jsx";
import RecentPublicationsPanel from "../dashboard/RecentPublicationsPanel.jsx";
import CollectionsPanel from "../dashboard/CollectionsPanel.jsx";
import DraftsPanel from "../dashboard/DraftsPanel.jsx";
import DashboardStats from "../dashboard/DashboardStats.jsx";
import DashboardIntro from "../dashboard/DashboardIntro.jsx";
import React from "react";

export default function DashboardPage({ data, owner, busy, onRefresh }) {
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
          <DraftsPanel data={data} drafts={drafts} owner={owner} />

          <CollectionsPanel data={data} />

          <RecentPublicationsPanel data={data} owner={owner} />
        </div>

        <div>
          <QuickActionsPanel owner={owner} />
          <PublishedSettingsPanel data={data} owner={owner} />
          <MediaChecklistPanel data={data} />
          {owner && <DeliveriesPanel jobs={jobs} />}
        </div>
      </div>
    </div>
  );
}
