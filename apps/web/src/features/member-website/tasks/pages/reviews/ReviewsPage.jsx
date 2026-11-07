import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Award, Sparkles } from "lucide-react";
import { api } from "../../../../../shared/api/client.js";
import Badge from "../../../components/Badge.jsx";
import EmptyState from "../../../components/EmptyState.jsx";
import LoadingState from "../../../components/LoadingState.jsx";
import SearchField from "../../../components/SearchField.jsx";
import EvaluationCard from "./EvaluationCard.jsx";

export default function ReviewsPage({ workspace }) {
  const [items, setItems] = useState(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await api("/tasks/evaluations"));
    } catch (e) {
      workspace.setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [workspace]);

  useEffect(() => {
    void Promise.resolve().then(loadQueue);
  }, [loadQueue]);

  const filtered = useMemo(() => {
    if (!items) return [];
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        (i.assignee_name || "").toLowerCase().includes(q) ||
        (i.assignee_email || "").toLowerCase().includes(q),
    );
  }, [items, query]);

  async function handleApprove(assignmentId, awardedPoints, feedback) {
    if (Number.isNaN(awardedPoints) || awardedPoints < 0) {
      workspace.setError("Enter a valid non-negative integer point score.");
      return;
    }
    await workspace.run(
      async () => {
        await api(`/tasks/evaluations/${assignmentId}`, {
          method: "POST",
          body: JSON.stringify({
            decision: "approve",
            awardedPoints: Math.round(awardedPoints),
            feedback: feedback.trim(),
          }),
        });
        await loadQueue();
      },
      `Approved submission and allocated ${Math.round(awardedPoints)} points`,
      true,
    );
  }

  async function handleRequestRevision(assignmentId, feedback) {
    if (!feedback.trim()) {
      workspace.setError(
        "Provide revision instructions so the member knows what to update.",
      );
      return;
    }
    await workspace.run(
      async () => {
        await api(`/tasks/evaluations/${assignmentId}`, {
          method: "POST",
          body: JSON.stringify({
            decision: "request_revision",
            feedback: feedback.trim(),
          }),
        });
        await loadQueue();
      },
      "Revision requested and member notified",
      true,
    );
  }

  return (
    <div className="tasks-reviews">
      <div className="tasks-toolbar">
        <Badge tone="eval">
          <Award size={13} aria-hidden="true" />{" "}
          {items ? `${items.length} pending evaluation` : "Loading queue…"}
        </Badge>

        <SearchField
          label="Search evaluation queue"
          placeholder="Filter by member or task title…"
          value={query}
          onChange={setQuery}
        />
      </div>

      {loading ? (
        <LoadingState>Loading pending submissions…</LoadingState>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Sparkles} title="Evaluation queue is clear">
          {items?.length
            ? "No submissions match your search filter."
            : workspace.isOwner
              ? "All submitted deliverables across the club have been reviewed."
              : "All submitted deliverables on tasks you assigned have been reviewed."}
        </EmptyState>
      ) : (
        <ul className="tasks-cards">
          {filtered.map((item) => (
            <EvaluationCard
              key={item.assignment_id}
              item={item}
              busy={workspace.busy}
              onApprove={handleApprove}
              onRequestRevision={handleRequestRevision}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
