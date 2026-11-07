import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Award,
  CheckCircle2,
  ExternalLink,
  Plus,
  Search,
  Send,
  Trash2,
  Zap,
} from "lucide-react";
import { api } from "../../../../shared/api/client.js";
import TaskModalDialog from "../../components/TaskModalDialog.jsx";
import {
  formatIstDateTime,
  getDeadlineMeta,
  getStatusBadge,
} from "../../utils/formatters.js";

const FILTERS = [
  { id: "all", label: "All assigned" },
  { id: "action", label: "Action needed" },
  { id: "waiting", label: "Waiting evaluation" },
  { id: "completed", label: "Completed" },
];

export default function MyTasksPage({ workspace }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState(null);
  const [loading, setLoading] = useState(true);

  const [activeAssignment, setActiveAssignment] = useState(null);
  const [modalOpenedAt, setModalOpenedAt] = useState(0);
  const [note, setNote] = useState("");
  const [links, setLinks] = useState([]);

  const openSubmitModal = useCallback((assignment) => {
    setActiveAssignment(assignment);
    setModalOpenedAt(Date.now());
    setNote(assignment.submission_note || "");
    const existingLinks = Array.isArray(assignment.submission_links)
      ? assignment.submission_links
      : [];
    setLinks(
      existingLinks.length > 0
        ? existingLinks.map((l) => ({ label: l.label || "", url: l.url || "" }))
        : [{ label: "", url: "" }],
    );
  }, []);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await api("/tasks/my-assignments");
      setItems(rows);
    } catch (e) {
      workspace.setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [workspace]);

  useEffect(() => {
    void Promise.resolve().then(loadAssignments);
  }, [loadAssignments]);

  useEffect(() => {
    const focusId = searchParams.get("focus");
    if (!focusId || !items) return;
    void Promise.resolve().then(() => {
      const match = items.find((i) => i.assignment_id === focusId);
      if (
        match &&
        (match.status === "assigned" || match.status === "revision_requested")
      ) {
        openSubmitModal(match);
      }
      const next = new URLSearchParams(searchParams);
      next.delete("focus");
      setSearchParams(next, { replace: true });
    });
  }, [items, openSubmitModal, searchParams, setSearchParams]);

  const filteredItems = useMemo(() => {
    if (!items) return [];
    const normalized = query.trim().toLowerCase();
    return items.filter((item) => {
      if (
        filter === "action" &&
        item.status !== "assigned" &&
        item.status !== "revision_requested"
      )
        return false;
      if (filter === "waiting" && item.status !== "pending_evaluation")
        return false;
      if (filter === "completed" && item.status !== "completed") return false;
      if (!normalized) return true;
      return (
        item.title.toLowerCase().includes(normalized) ||
        item.description.toLowerCase().includes(normalized) ||
        (item.assigner_name || "").toLowerCase().includes(normalized)
      );
    });
  }, [items, filter, query]);

  async function handleSubmitDeliverable(event) {
    event.preventDefault();
    if (!activeAssignment) return;
    const cleanedLinks = links
      .map((l) => ({ label: l.label.trim(), url: l.url.trim() }))
      .filter((l) => l.label || l.url);

    for (const l of cleanedLinks) {
      if (!l.label || !l.url) {
        workspace.setError(
          "Provide both a short label and an HTTPS URL for each proof link, or leave both empty.",
        );
        return;
      }
    }

    const result = await workspace.run(
      async () => {
        const res = await api(
          `/tasks/my-assignments/${activeAssignment.assignment_id}/submit`,
          {
            method: "POST",
            body: JSON.stringify({
              note: note.trim(),
              links: cleanedLinks,
            }),
          },
        );
        await loadAssignments();
        return res;
      },
      null,
      true,
    );

    if (result) {
      workspace.setMessage(
        result.status === "completed"
          ? `Task completed! ${result.awarded_points} points were allocated immediately.`
          : result.late_fallback
            ? "Submitted after deadline — routed to coordinator evaluation."
            : "Deliverable submitted and waiting for evaluation.",
      );
      setActiveAssignment(null);
    }
  }

  const submittingPastDeadline = activeAssignment
    ? modalOpenedAt > new Date(activeAssignment.deadline).getTime()
    : false;
  const willInstantAward = activeAssignment
    ? Boolean(
        activeAssignment.auto_award_points &&
          !submittingPastDeadline &&
          activeAssignment.status === "assigned",
      )
    : false;

  return (
    <div className="tasks-my-list">
      <div className="tasks-toolbar">
        <div
          className="tasks-filter-pills"
          role="group"
          aria-label="Filter assigned tasks"
        >
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={filter === f.id ? "is-active" : ""}
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <label className="tasks-search">
          <Search size={15} aria-hidden="true" />
          <span className="tasks-sr-only">Search my tasks</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, description, coordinator…"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
          />
        </label>
      </div>

      {loading ? (
        <div className="tasks-loading">
          <span className="tasks-loading-dot" /> Loading your tasks…
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="tasks-empty">
          <CheckCircle2 size={26} aria-hidden="true" />
          <h3>No matching tasks</h3>
          <p>
            {items?.length
              ? "Try switching the status filter or clearing your search query."
              : "Tasks assigned to you by KCF coordinators or leadership will appear here."}
          </p>
        </div>
      ) : (
        <ul className="tasks-cards">
          {filteredItems.map((item) => {
            const deadlineMeta = getDeadlineMeta(
              item.deadline,
              item.status,
              item.is_late,
            );
            const isOverdueOpen =
              (item.status === "assigned" ||
                item.status === "revision_requested") &&
              deadlineMeta.tone === "danger";
            const statusMeta = getStatusBadge(
              item.status,
              isOverdueOpen,
              item.late_fallback,
            );
            const canSubmit =
              !item.archived_at &&
              (item.status === "assigned" ||
                item.status === "revision_requested");
            const submissionLinks = Array.isArray(item.submission_links)
              ? item.submission_links
              : [];

            return (
              <li key={item.assignment_id} className="tasks-card">
                <div className="tasks-card-top">
                  <div className="tasks-badge-row">
                    <span className={`tasks-badge tone-${statusMeta.tone}`}>
                      {statusMeta.label}
                    </span>
                    <span
                      className={`tasks-badge ${item.auto_award_points ? "tone-instant" : "tone-eval"}`}
                    >
                      {item.auto_award_points ? (
                        <>
                          <Zap size={12} aria-hidden="true" /> Instant
                          completion job
                        </>
                      ) : (
                        <>
                          <Award size={12} aria-hidden="true" /> Evaluatory
                          review job
                        </>
                      )}
                    </span>
                    <span className={`tasks-badge priority-${item.priority}`}>
                      {item.priority} priority
                    </span>
                    <span className={`tasks-badge tone-${deadlineMeta.tone}`}>
                      {deadlineMeta.label}
                    </span>
                  </div>

                  <div className="tasks-points-box">
                    {item.status === "completed" ? (
                      <strong>
                        {item.awarded_points} / {item.max_points} pts awarded
                      </strong>
                    ) : (
                      <strong>Max {item.max_points} pts</strong>
                    )}
                  </div>
                </div>

                <h2>{item.title}</h2>
                <p className="tasks-card-meta">
                  Deadline: <strong>{formatIstDateTime(item.deadline)}</strong>{" "}
                  · Assigned by{" "}
                  <strong>{item.assigner_name || item.assigner_email}</strong>
                </p>

                <p className="tasks-description">{item.description}</p>

                {item.evaluation_feedback && (
                  <div
                    className={
                      "tasks-feedback-box " +
                      (item.status === "revision_requested" ? "is-revision" : "")
                    }
                  >
                    <strong>
                      {item.status === "revision_requested"
                        ? "Revision requested by evaluator:"
                        : `Evaluator feedback${item.evaluator_name ? ` (${item.evaluator_name})` : ""}:`}
                    </strong>
                    <p>{item.evaluation_feedback}</p>
                  </div>
                )}

                {(item.submitted_at || submissionLinks.length > 0) && (
                  <div className="tasks-submission-preview">
                    <small className="tasks-muted">
                      Submitted {formatIstDateTime(item.submitted_at)}
                      {item.is_late ? " (Late)" : " (On time)"}
                    </small>
                    {item.submission_note && <p>{item.submission_note}</p>}
                    {submissionLinks.length > 0 && (
                      <ul className="tasks-link-pills">
                        {submissionLinks.map((lnk, idx) => (
                          <li key={`${lnk.url}-${idx}`}>
                            <a
                              href={lnk.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {lnk.label}{" "}
                              <ExternalLink size={12} aria-hidden="true" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {canSubmit && (
                  <div className="tasks-card-footer">
                    <span className="tasks-muted tasks-small">
                      {item.auto_award_points
                        ? isOverdueOpen
                          ? "Deadline passed: submitting now will route to evaluator review."
                          : `Instant mode: completing before deadline awards ${item.max_points} pts immediately.`
                        : `Evaluatory mode: coordinator grades quality from 0 to ${item.max_points} pts.`}
                    </span>
                    <button
                      type="button"
                      className="tasks-primary"
                      onClick={() => openSubmitModal(item)}
                    >
                      <Send size={14} aria-hidden="true" />
                      {item.status === "revision_requested"
                        ? "Submit revised work"
                        : "Mark complete & submit"}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <TaskModalDialog
        open={Boolean(activeAssignment)}
        onClose={() => setActiveAssignment(null)}
        title={
          activeAssignment?.status === "revision_requested"
            ? "Submit revised deliverable"
            : "Complete & submit task"
        }
        subtitle={activeAssignment?.title}
      >
        {activeAssignment && (
          <form onSubmit={handleSubmitDeliverable} className="tasks-form">
            <div
              className={
                "tasks-mode-banner " +
                (willInstantAward ? "is-instant" : "is-eval")
              }
            >
              {willInstantAward ? (
                <>
                  <Zap size={16} aria-hidden="true" />
                  <div>
                    <strong>
                      Instant allocation ({activeAssignment.max_points} pts)
                    </strong>
                    <p>
                      Submitting now completes this task immediately and credits{" "}
                      {activeAssignment.max_points} points to your current IST
                      month.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <Award size={16} aria-hidden="true" />
                  <div>
                    <strong>
                      {activeAssignment.auto_award_points &&
                      submittingPastDeadline
                        ? "Late submission — routed to evaluation"
                        : `Evaluatory review (up to ${activeAssignment.max_points} pts)`}
                    </strong>
                    <p>
                      {activeAssignment.auto_award_points &&
                      submittingPastDeadline
                        ? "Because the deadline has passed, instant point allocation is paused and a coordinator will review your submission."
                        : `Your submission will move to Waiting for evaluation until reviewed (0–${activeAssignment.max_points} pts).`}
                    </p>
                  </div>
                </>
              )}
            </div>

            <label>
              Completion notes / summary
              <textarea
                rows={4}
                maxLength={4000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Briefly describe what you completed, key findings, or context for the reviewer…"
              />
            </label>

            <fieldset className="tasks-links-fieldset">
              <legend>Deliverable proof links (optional, HTTPS only)</legend>
              <span className="tasks-field-hint">
                Attach Google Docs, Slides, Sheets, GitHub PRs, or Figma links
                (up to 5).
              </span>
              {links.map((lnk, idx) => (
                <div key={idx} className="tasks-link-row">
                  <input
                    type="text"
                    aria-label={`Link ${idx + 1} label`}
                    placeholder="Label (e.g. Deck)"
                    maxLength={200}
                    value={lnk.label}
                    onChange={(e) => {
                      const next = [...links];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setLinks(next);
                    }}
                  />
                  <input
                    type="url"
                    aria-label={`Link ${idx + 1} HTTPS URL`}
                    placeholder="https://docs.google.com/..."
                    value={lnk.url}
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    onChange={(e) => {
                      const next = [...links];
                      next[idx] = { ...next[idx], url: e.target.value };
                      setLinks(next);
                    }}
                  />
                  <button
                    type="button"
                    aria-label={`Remove link ${idx + 1}`}
                    onClick={() =>
                      setLinks(
                        links.length === 1
                          ? [{ label: "", url: "" }]
                          : links.filter((_, i) => i !== idx),
                      )
                    }
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              ))}
              {links.length < 5 && (
                <button
                  type="button"
                  className="tasks-add-link"
                  onClick={() => setLinks([...links, { label: "", url: "" }])}
                >
                  <Plus size={14} aria-hidden="true" /> Add another link
                </button>
              )}
            </fieldset>

            <div className="tasks-dialog-actions">
              <button type="button" onClick={() => setActiveAssignment(null)}>
                Cancel
              </button>
              <button
                type="submit"
                className="tasks-primary"
                disabled={workspace.busy}
              >
                <Send size={14} aria-hidden="true" />
                {willInstantAward
                  ? `Complete & claim ${activeAssignment.max_points} pts`
                  : "Submit deliverable"}
              </button>
            </div>
          </form>
        )}
      </TaskModalDialog>
    </div>
  );
}
