import React from "react";
import { Link } from "react-router-dom";

import RecordList from "./RecordList.jsx";
export default function RecentPublicationsPanel({ data, isOwner }) {
  return (
    <section className="dashboard-panel" aria-labelledby="dashboard-recent">
      <div className="dashboard-panel-heading">
        <h2 id="dashboard-recent">Recent publications</h2>
        {isOwner && <Link to="/admin/audit">View activity →</Link>}
      </div>
      <p className="dashboard-caption">
        The five most recent publications that are still enabled.
      </p>
      <RecordList
        records={data.recent}
        published
        empty="No published content yet."
      />
    </section>
  );
}
