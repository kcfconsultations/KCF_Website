import JobCard from "../jobs/JobCard.jsx";
import StatusFilter from "../components/StatusFilter.jsx";

import React, { useState } from "react";
import { RefreshCw } from "lucide-react";

import { EmptyState } from "../components/AdminUI.jsx";

export default function JobsPage({ data, busy, run }) {
  const [status, setStatus] = useState("all");
  const records = data.filter(
    (job) => status === "all" || status === job.status,
  );
  return (
    <div data-component="admin-jobs">
      <div className="admin-toolbar">
        <StatusFilter
          value={status}
          onChange={setStatus}
          options={["pending", "processing", "done", "failed"]}
        />
        <span className="admin-muted">
          {records.length} of {data.length} recent jobs
        </span>
        <button
          disabled={busy}
          onClick={() => void run(() => Promise.resolve(), "Jobs updated")}
        >
          <RefreshCw size={15} aria-hidden="true" />
          Refresh jobs
        </button>
      </div>
      <p className="content-help">
        A published revision is not a deployment confirmation. Pending jobs may
        be waiting for the worker or a retry.
      </p>
      {records.length ? (
        <div className="admin-jobs-list">
          {records.map((job) => (
            <JobCard key={job.id} job={job} busy={busy} run={run} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={
            data.length ? "No jobs with this status" : "No background jobs yet"
          }
        >
          {data.length
            ? "Select another status to see recent jobs."
            : "Email, publishing, and media operations will appear here."}
        </EmptyState>
      )}
    </div>
  );
}
