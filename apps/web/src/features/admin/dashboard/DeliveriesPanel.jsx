import React from "react";
import { Link } from "react-router-dom";

export default function DeliveriesPanel({ jobs }) {
  return (
    <section className="dashboard-panel" aria-labelledby="dashboard-deliveries">
      <h2 id="dashboard-deliveries">Background deliveries</h2>
      <p className={jobs.failed ? "admin-error" : "dashboard-caption"}>
        {jobs.failed
          ? `${jobs.failed} failed ${jobs.failed === 1 ? "delivery needs" : "deliveries need"} review.`
          : "No failed deliveries recorded."}
      </p>
      <dl className="dashboard-settings">
        <div>
          <dt>Queued</dt>
          <dd>{jobs.pending || 0}</dd>
        </div>
        <div>
          <dt>Processing</dt>
          <dd>{jobs.processing || 0}</dd>
        </div>
        <div>
          <dt>Failed</dt>
          <dd>{jobs.failed || 0}</dd>
        </div>
      </dl>
      <p className="dashboard-caption">
        Email, deployment requests, and media cleanup. Queued deliveries may be
        awaiting retry.
      </p>
      <Link className="dashboard-text-link" to="/admin/jobs">
        Review deliveries →
      </Link>
    </section>
  );
}
