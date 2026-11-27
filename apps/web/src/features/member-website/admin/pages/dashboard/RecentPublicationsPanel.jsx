import React from "react";
import RedirectLink from "../../../components/RedirectLink.jsx";
import DashboardPanel from "../../components/DashboardPanel.jsx";
import RecordList from "./RecordList.jsx";

export default function RecentPublicationsPanel({ data, isOwner }) {
  return (
    <DashboardPanel
      headingId="dashboard-recent"
      title="Recent publications"
      headerAction={
        isOwner ? (
          <RedirectLink to="/admin/audit" variant="accent">
            View activity
          </RedirectLink>
        ) : null
      }
      caption="The five most recent publications that are still enabled."
    >
      <RecordList
        records={data.recent}
        published
        empty="No published content yet."
      />
    </DashboardPanel>
  );
}
