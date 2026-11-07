import React from "react";
import { RefreshCw } from "lucide-react";
import Button from "../../../components/Button.jsx";
import { date } from "./dashboard-model.js";

export default function DashboardIntro({ data, busy, onRefresh }) {
  return (
    <div className="dashboard-intro">
      <div>
        <span className="dashboard-eyebrow">WORKSPACE OVERVIEW</span>
        <h2>Workspace at a glance</h2>
        <p>Review incoming messages, finish drafts, and keep KCF up to date.</p>
      </div>
      <div className="dashboard-refresh">
        <Button onClick={onRefresh} disabled={busy}>
          <RefreshCw size={15} aria-hidden="true" />{" "}
          {busy ? "Refreshing…" : "Refresh overview"}
        </Button>
        <small>
          Updated <time dateTime={data.updatedAt}>{date(data.updatedAt)}</time>
        </small>
      </div>
    </div>
  );
}
