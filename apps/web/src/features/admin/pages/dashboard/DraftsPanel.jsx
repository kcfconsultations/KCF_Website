import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Inbox } from "lucide-react";

import RecordList from "./RecordList.jsx";
export default function DraftsPanel({ data, drafts, isOwner }) {
  return (
    <section className="dashboard-panel" aria-labelledby="dashboard-drafts">
      <div className="dashboard-panel-heading">
        <h2 id="dashboard-drafts">Ready for your attention</h2>
        <span className="dashboard-badge">{drafts} drafts</span>
      </div>
      <p className="dashboard-caption">
        Save and publish separately. Draft changes are not on the website yet.
      </p>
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
        empty="No saved drafts waiting. Open Content to start an update."
      />
      {drafts > data.drafts.length && (
        <Link className="dashboard-text-link" to="/admin/content">
          View all {drafts} drafts in Content →
        </Link>
      )}
      {!isOwner && (
        <p className="dashboard-caption">
          An owner manages social links, footer, and event settings.
        </p>
      )}
    </section>
  );
}
