import React from "react";
import Badge from "../../../components/Badge.jsx";
import DashboardPanel from "../../components/DashboardPanel.jsx";
import KeyValueList from "../../components/KeyValueList.jsx";
import { contentUrl, date } from "./dashboard-model.js";

export default function PublishedSettingsPanel({ data, isOwner }) {
  return (
    <DashboardPanel
      headingId="dashboard-settings"
      title="Published settings"
      footerLink={
        isOwner
          ? { to: contentUrl("site-settings"), label: "Edit site settings" }
          : null
      }
    >
      {data.settings ? (
        <>
          <KeyValueList
            items={[
              {
                label: "Join the event",
                value: (
                  <Badge
                    status={data.settings.event_enabled ? "ready" : undefined}
                  >
                    {data.settings.event_enabled ? "Enabled" : "Disabled"}
                  </Badge>
                ),
              },
              { label: "Social links", value: data.settings.social_links },
              {
                label: "Footer contacts",
                value: data.settings.footer_contacts,
              },
            ]}
          />
          <p className="dashboard-caption">
            Published {date(data.settings.published_at)}. Publication does not
            confirm a completed website deployment.
          </p>
        </>
      ) : (
        <p className="dashboard-empty">No published site settings.</p>
      )}
    </DashboardPanel>
  );
}
