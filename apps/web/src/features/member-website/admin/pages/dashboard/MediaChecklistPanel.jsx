import React from "react";
import DashboardPanel from "../../components/DashboardPanel.jsx";

export default function MediaChecklistPanel({ data }) {
  return (
    <DashboardPanel
      headingId="dashboard-media"
      title="Media checklist"
      footerLink={{ to: "/admin/media", label: "Open media library" }}
    >
      <p>
        {data.media.missing_alt
          ? `${data.media.missing_alt} ready images need alt text.`
          : data.media.ready
            ? "All ready images have alt text."
            : "No ready images yet. Upload your first image."}
      </p>
      <p className="dashboard-caption">
        {data.media.pending
          ? `${data.media.pending} uploads have not completed. Check the media library before using them.`
          : "No uploads waiting to finish."}
      </p>
    </DashboardPanel>
  );
}
