import React, { useId, useState } from "react";
import { api } from "../../../../../shared/api/client.js";
import Button from "../../../components/Button.jsx";
import ModalDialog from "../../../components/ModalDialog.jsx";

function PointAdjustmentForm({
  initialUserId,
  initialMonth,
  members,
  workspace,
  onSaved,
  onClose,
}) {
  const memberSelectId = useId();
  const monthInputId = useId();
  const pointsInputId = useId();
  const noteTextareaId = useId();

  const [userId, setUserId] = useState(initialUserId);
  const [month, setMonth] = useState(initialMonth);
  const [points, setPoints] = useState(10);
  const [note, setNote] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const numericPoints = Number(points);
    if (!userId) {
      workspace.notifyError(
        "Select a member for the point adjustment.",
        "Member required",
      );
      return;
    }
    if (!Number.isInteger(numericPoints) || numericPoints === 0) {
      workspace.notifyError(
        "Enter a non-zero whole number of points (positive for bonus, negative for deduction).",
        "Invalid point adjustment",
      );
      return;
    }

    const saved = await workspace.run(
      async () => {
        const res = await api("/tasks/points/adjust", {
          method: "POST",
          body: JSON.stringify({
            userId,
            points: numericPoints,
            periodMonth: month,
            note: note.trim(),
          }),
        });
        await onSaved();
        return res;
      },
      "Manual point adjustment recorded in ledger",
      true,
    );

    if (saved) onClose();
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor={memberSelectId}>
        Member
        <select
          id={memberSelectId}
          required
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
        >
          {members.map((m) => (
            <option key={m.userId} value={m.userId}>
              {m.name || m.email} ({m.email} · {m.role})
            </option>
          ))}
        </select>
      </label>

      <div className="tasks-form-grid">
        <label htmlFor={monthInputId}>
          Period month (IST)
          <input
            id={monthInputId}
            type="month"
            required
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </label>

        <label htmlFor={pointsInputId}>
          Points (+ bonus / - deduction)
          <input
            id={pointsInputId}
            type="number"
            required
            min={-10000}
            max={10000}
            value={points}
            onChange={(e) => setPoints(e.target.value)}
          />
        </label>
      </div>

      <label htmlFor={noteTextareaId}>
        Audit reason (visible in member ledger)
        <textarea
          id={noteTextareaId}
          required
          minLength={3}
          maxLength={1000}
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Facilitated case prep workshop for first-year analysts"
        />
      </label>

      <div className="tasks-dialog-actions">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={workspace.busy}>
          Save ledger adjustment
        </Button>
      </div>
    </form>
  );
}

export default function PointAdjustmentModal({
  adjustTarget,
  members = [],
  workspace,
  onSaved,
  onClose,
}) {
  return (
    <ModalDialog
      open={Boolean(adjustTarget)}
      onClose={onClose}
      title="Manual contribution point adjustment"
      subtitle="Record an audited bonus or deduction for events, workshops, or offline deliverables."
    >
      {adjustTarget && (
        <PointAdjustmentForm
          key={`${adjustTarget.userId}-${adjustTarget.month}-${adjustTarget.nonce}`}
          initialUserId={adjustTarget.userId}
          initialMonth={adjustTarget.month}
          members={members}
          workspace={workspace}
          onSaved={onSaved}
          onClose={onClose}
        />
      )}
    </ModalDialog>
  );
}
