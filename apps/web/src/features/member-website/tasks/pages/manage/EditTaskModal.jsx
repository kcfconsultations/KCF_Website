import React, { useCallback, useId, useState } from "react";
import { api } from "../../../../../shared/api/client.js";
import Button from "../../../components/Button.jsx";
import ModalDialog from "../../../components/ModalDialog.jsx";
import AssigneePicker from "../../components/AssigneePicker.jsx";
import InstantAllocationSwitch from "../../components/InstantAllocationSwitch.jsx";
import {
  fromDatetimeLocalValue,
  toDatetimeLocalValue,
} from "../../utils/formatters.js";

export default function EditTaskModal({
  task,
  assignees,
  workspace,
  onClose,
  onSaved,
}) {
  const titleId = useId();
  const descId = useId();
  const deadlineId = useId();
  const pointsId = useId();
  const priorityId = useId();

  const [title, setTitle] = useState(() => task?.title || "");
  const [description, setDescription] = useState(() => task?.description || "");
  const [deadlineLocal, setDeadlineLocal] = useState(() =>
    task ? toDatetimeLocalValue(task.deadline) : "",
  );
  const [maxPoints, setMaxPoints] = useState(() => task?.max_points ?? 50);
  const [priority, setPriority] = useState(() => task?.priority || "medium");
  const [autoAwardPoints, setAutoAwardPoints] = useState(() =>
    Boolean(task?.auto_award_points),
  );
  const [addIds, setAddIds] = useState([]);

  const toggleAdditionalAssignee = useCallback((id) => {
    setAddIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }, []);

  async function handleSaveEdit(event) {
    event.preventDefault();
    if (!task) return;
    const isoDeadline = fromDatetimeLocalValue(deadlineLocal);
    if (!isoDeadline) {
      workspace.notifyError("Provide a valid deadline.", "Invalid deadline");
      return;
    }

    const updated = await workspace.run(
      async () => {
        const res = await api(`/tasks/${task.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
            deadline: isoDeadline,
            maxPoints: Number(maxPoints),
            priority,
            autoAwardPoints,
            ...(addIds.length > 0 ? { addAssigneeIds: addIds } : {}),
          }),
        });
        await onSaved();
        return res;
      },
      "Task updated",
      true,
    );

    if (updated) onClose();
  }

  return (
    <ModalDialog
      open={Boolean(task)}
      onClose={onClose}
      title="Edit task & deadline"
      subtitle={task?.title}
    >
      {task && (
        <form onSubmit={handleSaveEdit}>
          <label htmlFor={titleId}>
            Task title
            <input
              id={titleId}
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label htmlFor={descId}>
            Description
            <textarea
              id={descId}
              required
              rows={4}
              maxLength={10000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <div className="tasks-form-grid">
            <label htmlFor={deadlineId}>
              Deadline
              <input
                id={deadlineId}
                type="datetime-local"
                required
                value={deadlineLocal}
                onChange={(e) => setDeadlineLocal(e.target.value)}
              />
            </label>
            <label htmlFor={pointsId}>
              Max points
              <input
                id={pointsId}
                type="number"
                required
                min={1}
                max={10000}
                value={maxPoints}
                onChange={(e) => setMaxPoints(e.target.value)}
              />
            </label>
          </div>
          <label htmlFor={priorityId}>
            Priority
            <select
              id={priorityId}
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="low">Low priority</option>
              <option value="medium">Medium priority</option>
              <option value="high">High priority</option>
            </select>
          </label>

          <InstantAllocationSwitch
            checked={autoAwardPoints}
            onChange={setAutoAwardPoints}
            description="Toggle whether on-time completions auto-allocate max points or wait for evaluation."
          />

          <fieldset>
            <legend>Add additional assignees (optional)</legend>
            <AssigneePicker
              assignees={assignees}
              selectedIds={addIds}
              onToggle={toggleAdditionalAssignee}
              ariaLabel="Additional assignees selection list"
            />
          </fieldset>

          <div className="tasks-dialog-actions">
            <Button onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={workspace.busy}>
              Save changes
            </Button>
          </div>
        </form>
      )}
    </ModalDialog>
  );
}
