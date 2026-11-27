import React, { useId, useState } from "react";
import { Award, Plus, Send, Trash2, Zap } from "lucide-react";
import { api } from "../../../../../shared/api/client.js";
import Button from "../../../components/Button.jsx";
import ModalDialog from "../../../components/ModalDialog.jsx";

function getInitialLinks(assignment) {
  const existing = Array.isArray(assignment?.submission_links)
    ? assignment.submission_links
    : [];
  return existing.length > 0
    ? existing.map((l) => ({ label: l.label || "", url: l.url || "" }))
    : [{ label: "", url: "" }];
}

export default function SubmitDeliverableModal({
  assignment,
  openedAt,
  onClose,
  onSubmitted,
  workspace,
}) {
  const linksHintId = useId();
  const [note, setNote] = useState(() => assignment?.submission_note || "");
  const [links, setLinks] = useState(() => getInitialLinks(assignment));

  const submittingPastDeadline = assignment
    ? openedAt > new Date(assignment.deadline).getTime()
    : false;
  const willInstantAward = assignment
    ? Boolean(
        assignment.auto_award_points &&
          !submittingPastDeadline &&
          assignment.status === "assigned",
      )
    : false;

  async function handleSubmitDeliverable(event) {
    event.preventDefault();
    if (!assignment) return;
    const cleanedLinks = links
      .map((l) => ({ label: l.label.trim(), url: l.url.trim() }))
      .filter((l) => l.label || l.url);

    for (const l of cleanedLinks) {
      if (!l.label || !l.url) {
        workspace.notifyError(
          "Provide both a short label and an HTTPS URL for each proof link, or leave both empty.",
          "Incomplete proof link",
        );
        return;
      }
    }

    const result = await workspace.run(
      async () => {
        const res = await api(
          `/tasks/my-assignments/${assignment.assignment_id}/submit`,
          {
            method: "POST",
            body: JSON.stringify({
              note: note.trim(),
              links: cleanedLinks,
            }),
          },
        );
        await onSubmitted();
        return res;
      },
      null,
      true,
    );

    if (result) {
      workspace.notifySuccess(
        result.status === "completed"
          ? `Task completed! ${result.awarded_points} points were allocated immediately.`
          : result.late_fallback
            ? "Submitted after deadline — routed to coordinator evaluation."
            : "Deliverable submitted and waiting for evaluation.",
        result.status === "completed"
          ? "Task completed"
          : "Deliverable submitted",
      );
      onClose();
    }
  }

  return (
    <ModalDialog
      open={Boolean(assignment)}
      onClose={onClose}
      title={
        assignment?.status === "revision_requested"
          ? "Submit revised deliverable"
          : "Complete & submit task"
      }
      subtitle={assignment?.title}
    >
      {assignment && (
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
                    Instant allocation ({assignment.max_points} pts)
                  </strong>
                  <p>
                    Submitting now completes this task immediately and credits{" "}
                    {assignment.max_points} points to your current IST month.
                  </p>
                </div>
              </>
            ) : (
              <>
                <Award size={16} aria-hidden="true" />
                <div>
                  <strong>
                    {assignment.auto_award_points && submittingPastDeadline
                      ? "Late submission — routed to evaluation"
                      : `Evaluatory review (up to ${assignment.max_points} pts)`}
                  </strong>
                  <p>
                    {assignment.auto_award_points && submittingPastDeadline
                      ? "Because the deadline has passed, instant point allocation is paused and a coordinator will review your submission."
                      : `Your submission will move to Waiting for evaluation until reviewed (0–${assignment.max_points} pts).`}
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

          <fieldset
            className="tasks-links-fieldset"
            aria-describedby={linksHintId}
          >
            <legend>Deliverable proof links (optional, HTTPS only)</legend>
            <span id={linksHintId} className="tasks-field-hint">
              Attach Google Docs, Slides, Sheets, GitHub PRs, or Figma links (up
              to 5).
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
                <Button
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
                </Button>
              </div>
            ))}
            {links.length < 5 && (
              <Button
                size="sm"
                className="tasks-add-link"
                onClick={() => setLinks([...links, { label: "", url: "" }])}
              >
                <Plus size={14} aria-hidden="true" /> Add another link
              </Button>
            )}
          </fieldset>

          <div className="tasks-dialog-actions">
            <Button onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={workspace.busy}>
              <Send size={14} aria-hidden="true" />
              {willInstantAward
                ? `Complete & claim ${assignment.max_points} pts`
                : "Submit deliverable"}
            </Button>
          </div>
        </form>
      )}
    </ModalDialog>
  );
}
