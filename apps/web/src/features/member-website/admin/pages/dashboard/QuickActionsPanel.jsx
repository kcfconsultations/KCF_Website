import React from "react";
import RedirectLink from "../../../components/RedirectLink.jsx";
import DashboardPanel from "../../components/DashboardPanel.jsx";
import { contentUrl } from "./dashboard-model.js";

export default function QuickActionsPanel({ isOwner }) {
  return (
    <DashboardPanel headingId="dashboard-shortcuts" title="Quick actions">
      <div className="dashboard-shortcuts">
        <RedirectLink
          to="/admin/inquiries"
          variant="row"
          arrow="external"
          iconSize={16}
        >
          Review inquiries
        </RedirectLink>
        <RedirectLink
          to={contentUrl("member")}
          variant="row"
          arrow="external"
          iconSize={16}
        >
          Manage members
        </RedirectLink>
        <RedirectLink
          to="/admin/media"
          variant="row"
          arrow="external"
          iconSize={16}
        >
          Upload an image
        </RedirectLink>
        {isOwner && (
          <RedirectLink
            to="/admin/admins"
            variant="row"
            arrow="external"
            iconSize={16}
          >
            Manage administrator access
          </RedirectLink>
        )}
      </div>
    </DashboardPanel>
  );
}
