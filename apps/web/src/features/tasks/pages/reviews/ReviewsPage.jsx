import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import { api } from "../../../../shared/api/client.js";
import {
  formatDurationCompact,
  formatIstDateTime,
} from "../../utils/formatters.js";

function EvaluationCard({ item, busy, onApprove, onRequestRevision }) {
  const [points, setPoints] = useState(() => item.max_points);
  const [feedback, setFeedback] = useState(
    () => item.evaluation_feedback || "",
  );
  const links = Array.isArray(item.submission_links)
    ? item.submission_links
    : [];

  return (
    <li className="tasks-card">
      <div className="tasks-card-top">
        <div className="tasks-badge-row">
          <span className="tasks-badge tone-info">
            {item.assignee_name || item.assignee_email}
          </span>
          {item.is_late ? (
            <span className="tasks-badge tone-danger">
              Late by {formatDurationCompact(item.late_delay_seconds)}
            </span>
          ) : (
            <span className="tasks-badge tone-success">Submitted on time</span>
          )}
          {item.late_fallback && (
            <span className="tasks-badge tone-warning">
              Auto-routed from Instant mode (late)
            </span>
          )}
        </div>
        <div className="tasks-points-box">
          <strong>Max {item.max_points} pts</strong>
        </div>
      </div>

      <h2>{item.title}</h2>
      <p className="tasks-card-meta">
        Submitted by{" "}
        <strong>
          {item.assignee_name || "Member"} ({item.assignee_email})
        </strong>{" "}
        on <strong>{formatIstDateTime(item.submitted_at)}</strong> · Deadline
        was <strong>{formatIstDateTime(item.deadline)}</strong>
      </p>

      <p className="tasks-description">{item.description}</p>

      <div className="tasks-submission-preview">
        <strong>Member submission notes</strong>
        <p>{item.submission_note || "No written note provided."}</p>
        {links.length > 0 && (
          <ul className="tasks-link-pills">
            {links.map((lnk, idx) => (
              <li key={`${lnk.url}-${idx}`}>
                <a href={lnk.url} target="_blank" rel="noopener noreferrer">
                  {lnk.label} <ExternalLink size={12} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="tasks-grade-box">
        <div className="tasks-grade-controls">
          <label>
            Points to allocate (0 – {item.max_points})
            <input
              type="number"
              min={0}
              max={item.max_points}
              value={points}
              onChange={(e) => setPoints(e.target.value)}
            />
          </label>
          <div
            className="tasks-preset-pills"
            role="group"
            aria-label="Quick point presets"
          >
            <button
              type="button"
              onClick={() => setPoints(item.max_points)}
            >
              100% ({item.max_points})
            </button>
            <button
              type="button"
              onClick={() => setPoints(Math.round(item.max_points * 0.75))}
            >
              75% ({Math.round(item.max_points * 0.75)})
            </button>
            <button
              type="button"
              onClick={() => setPoints(Math.round(item.max_points * 0.5))}
            >
              50% ({Math.round(item.max_points * 0.5)})
            </button>
            <button type="button" onClick={() => setPoints(0)}>
              0 pts
            </button>
          </div>
        </div>

        <label>
          Evaluator feedback / revision instructions
          <textarea
            rows={3}
            maxLength={4000}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Share constructive feedback on quality, or specify what needs revision…"
          />
        </label>

        <div className="tasks-card-footer" style={{ marginTop: "8px" }}>
          <button
            type="button"
            className="tasks-danger"
            disabled={busy}
            onClick={() => onRequestRevision(item.assignment_id, feedback)}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Request revision
          </button>

          <button
            type="button"
            className="tasks-primary"
            disabled={busy}
            onClick={() =>
              onApprove(item.assignment_id, Number(points), feedback)
            }
          >
            <CheckCircle2 size={14} aria-hidden="true" />
            Approve & allocate {points} pts
          </button>
        </div>
      </div>
    </li>
  );
}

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
        <span className="tasks-badge tone-eval">
          <Award size={13} aria-hidden="true" />{" "}
          {items ? `${items.length} pending evaluation` : "Loading queue…"}
        </span>

        <label className="tasks-search">
          <Search size={15} aria-hidden="true" />
          <span className="tasks-sr-only">Search evaluation queue</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by member or task title…"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
          />
        </label>
      </div>

      {loading ? (
        <div className="tasks-loading">
          <span className="tasks-loading-dot" /> Loading pending submissions…
        </div>
      ) : filtered.length === 0 ? (
        <div className="tasks-empty">
          <Sparkles size={26} aria-hidden="true" />
          <h3>Evaluation queue is clear</h3>
          <p>
            {items?.length
              ? "No submissions match your search filter."
              : workspace.isOwner
                ? "All submitted deliverables across the club have been reviewed."
                : "All submitted deliverables on tasks you assigned have been reviewed."}
          </p>
        </div>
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
