import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Inbox } from "lucide-react";
import Badge from "../../../components/Badge.jsx";
import DashboardPanel from "../../components/DashboardPanel.jsx";
import RecordList from "./RecordList.jsx";

export default function DraftsPanel({ data, drafts, isOwner }) {
  return (
    <DashboardPanel
      headingId="dashboard-drafts"
      title="Ready for your attention"
      headerAction={<Badge>{drafts} drafts</Badge>}
      caption="Save and publish separately. Draft changes are not on the website yet."
      footerLink={
        drafts > data.drafts.length
          ? {
              to: "/admin/content",
              label: `View all ${drafts} drafts in Content`,
            }
          : null
      }
    >
      {data.inquiries > 0 && (
        <Link className="dashboard-callout" to="/admin/inquiries">
          <Inbox size={20} aria-hidden="true" />
          <span>
            <strong>
              {data.inquiries} new{" "}
              {data.inquiries === 1 ? "inquiry" : "inquiries"}
            </strong>
            <small>Open the inbox to review and update their status.</small>
          </span>
          <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      )}
      <RecordList
        records={data.drafts}
        entryState="saved-unpublished"
        stateLabel="Saved draft (unpublished)"
        empty="No saved drafts waiting. Open Content to start an update."
      />
      {!isOwner && (
        <p className="dashboard-caption">
          An owner manages social links, footer, and event settings.
        </p>
      )}
    </DashboardPanel>
  );
}
