import React, { useState } from "react";
import { ArrowRight, History } from "lucide-react";
import { api } from "../../../../../shared/api/client.js";
import Button, { ButtonLink } from "../../../components/Button.jsx";
import LoadingState from "../../../components/LoadingState.jsx";
import { formatIstMonthLabel } from "../../utils/formatters.js";
import OverviewStatsGrid from "./OverviewStatsGrid.jsx";
import PointsHistoryModal from "./PointsHistoryModal.jsx";
import UrgentDeliverablesPanel from "./UrgentDeliverablesPanel.jsx";

export default function OverviewPage({ workspace }) {
  const { meData, canAssign, refreshSummary } = workspace;
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historyData, setHistoryData] = useState(null);

  async function openHistory() {
    setHistoryOpen(true);
    setHistoryLoading(true);
    setHistoryError("");
    try {
      setHistoryData(await api("/tasks/me/points-history"));
    } catch (e) {
      setHistoryError(e.message);
      workspace.notifyError(
        e.message,
        "Point history could not be loaded",
      );
    } finally {
      setHistoryLoading(false);
    }
  }

  if (!meData) {
    return <LoadingState>Loading workspace overview…</LoadingState>;
  }

  return (
    <div className="tasks-overview">
      <section
        className="tasks-points-hero"
        aria-label="Current month contribution points"
      >
        <div className="tasks-points-hero-main">
          <p className="tasks-eyebrow">
            PERSONAL CONTRIBUTION ·{" "}
            {formatIstMonthLabel(meData.currentMonth).toUpperCase()}
          </p>
          <div className="tasks-points-value">
            <strong>{meData.currentMonthPoints}</strong>
            <span>pts this month</span>
          </div>
          <p className="tasks-muted">
            Points are private to your account and leadership, and are credited
            to the IST month in which your deliverable was submitted.
          </p>
        </div>
        <div className="tasks-points-hero-actions">
          <Button variant="secondary" onClick={openHistory}>
            <History size={15} aria-hidden="true" />
            Past months point history
          </Button>
          <Button
            onClick={() =>
              void workspace.run(
                refreshSummary,
                "Your workspace summary is up to date",
                false,
              )
            }
          >
            Refresh
          </Button>
        </div>
      </section>

      {canAssign && meData.pendingReviewsCount > 0 && (
        <div className="tasks-callout tasks-callout-info">
          <div>
            <strong>
              {meData.pendingReviewsCount} submission
              {meData.pendingReviewsCount === 1 ? "" : "s"} waiting in your
              evaluation queue
            </strong>
            <p>
              Review member deliverables to award quality-adjusted points or
              request revisions.
            </p>
          </div>
          <ButtonLink variant="primary" to="/tasks/reviews">
            Open evaluation queue <ArrowRight size={14} aria-hidden="true" />
          </ButtonLink>
        </div>
      )}

      <OverviewStatsGrid summary={meData.summary || {}} />

      <UrgentDeliverablesPanel urgent={meData.urgentAssignments || []} />

      <PointsHistoryModal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        loading={historyLoading}
        error={historyError}
        data={historyData}
        onRetry={openHistory}
      />
    </div>
  );
}
