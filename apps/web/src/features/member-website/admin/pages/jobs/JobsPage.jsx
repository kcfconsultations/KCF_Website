import React, { useState } from "react";
import { RefreshCw } from "lucide-react";
import Button from "../../../components/Button.jsx";
import EmptyState from "../../../components/EmptyState.jsx";
import StatusFilter from "../../../components/StatusFilter.jsx";
import AdminToolbar from "../../components/AdminToolbar.jsx";
import { readable } from "../../lib/format.js";
import JobCard from "./JobCard.jsx";

export default function JobsPage({ data, busy, run }) {
  const [status, setStatus] = useState("all");
  const records = data.filter(
    (job) => status === "all" || status === job.status,
  );
  return (
    <div data-component="admin-jobs">
      <AdminToolbar
        countLabel={`${records.length} of ${data.length} recent jobs`}
        actions={
          <Button
            disabled={busy}
            onClick={() => void run(() => Promise.resolve(), "Jobs updated")}
          >
            <RefreshCw size={15} aria-hidden="true" />
            Refresh jobs
          </Button>
        }
      >
        <StatusFilter
          value={status}
          onChange={setStatus}
          options={["pending", "processing", "done", "failed"]}
          formatOption={readable}
        />
      </AdminToolbar>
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
