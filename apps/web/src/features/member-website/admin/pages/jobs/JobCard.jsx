import { api } from "../../../../../shared/api/client.js";
import React from "react";
import { RefreshCw } from "lucide-react";
import Badge from "../../../components/Badge.jsx";
import { dateTime, readable } from "../../lib/format.js";

export default function JobCard({ job, busy, run }) {
  return (
    <article className="admin-surface admin-job">
      <div className="admin-panel-heading">
        <div>
          <h2>{readable(job.type)}</h2>
          <p className="admin-muted">
            <time dateTime={job.created_at}>{dateTime(job.created_at)}</time> ·{" "}
            {job.attempts} {job.attempts === 1 ? "attempt" : "attempts"}
          </p>
        </div>
        <Badge status={job.status}>{readable(job.status)}</Badge>
      </div>
      {job.last_error && <p className="admin-job-error">{job.last_error}</p>}
      {job.status === "failed" && (
        <button
          disabled={busy}
          onClick={() =>
            void run(
              () =>
                api("/admin/jobs/" + job.id + "/retry", {
                  method: "POST",
                  body: "{}",
                }),
              "Retry queued",
            )
          }
        >
          <RefreshCw size={15} aria-hidden="true" />
          Retry
        </button>
      )}
      <details className="admin-job-details">
        <summary>Job details</summary>
        <p>Job ID: {job.id}</p>
      </details>
    </article>
  );
}
