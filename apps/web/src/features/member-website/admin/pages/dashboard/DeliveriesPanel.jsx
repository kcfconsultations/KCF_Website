import React from "react";
import DashboardPanel from "../../components/DashboardPanel.jsx";
import KeyValueList from "../../components/KeyValueList.jsx";

export default function DeliveriesPanel({ jobs }) {
  return (
    <DashboardPanel
      headingId="dashboard-deliveries"
      title="Background deliveries"
      footerLink={{ to: "/admin/jobs", label: "Review deliveries" }}
    >
      <p className={`dashboard-caption${jobs.failed ? " is-danger" : ""}`}>
        {jobs.failed
          ? `${jobs.failed} failed ${jobs.failed === 1 ? "delivery needs" : "deliveries need"} review.`
          : "No failed deliveries recorded."}
      </p>
      <KeyValueList
        items={[
          { label: "Queued", value: jobs.pending || 0 },
          { label: "Processing", value: jobs.processing || 0 },
          { label: "Failed", value: jobs.failed || 0 },
        ]}
      />
      <p className="dashboard-caption">
        Email, deployment requests, and media cleanup. Queued deliveries may be
        awaiting retry.
      </p>
    </DashboardPanel>
  );
}
