import React, { useCallback, useId, useState } from "react";
import { PlusCircle } from "lucide-react";
import { api } from "../../../../../shared/api/client.js";
import Button from "../../../components/Button.jsx";
import PanelHeading from "../../../components/PanelHeading.jsx";
import AssigneePicker from "../../components/AssigneePicker.jsx";
import InstantAllocationSwitch from "../../components/InstantAllocationSwitch.jsx";
import {
  fromDatetimeLocalValue,
  toDatetimeLocalValue,
} from "../../utils/formatters.js";

export default function CreateTaskForm({ assignees, workspace, onCreated }) {
  const titleId = useId();
  const descId = useId();
  const deadlineId = useId();
  const pointsId = useId();
  const priorityId = useId();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadlineLocal, setDeadlineLocal] = useState(() =>
    toDatetimeLocalValue(),
  );
  const [maxPoints, setMaxPoints] = useState(50);
  const [priority, setPriority] = useState("medium");
  const [autoAwardPoints, setAutoAwardPoints] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [assigneeFilter, setAssigneeFilter] = useState("");

  const toggleAssignee = useCallback((id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }, []);

  const handleSelectAll = useCallback(() => {
    setSelectedIds(assignees.map((a) => a.id));
  }, [assignees]);

  const handleClearAll = useCallback(() => {
    setSelectedIds([]);
  }, []);

  async function handleCreateTask(event) {
    event.preventDefault();
    const isoDeadline = fromDatetimeLocalValue(deadlineLocal);
    if (!isoDeadline) {
      workspace.notifyError(
        "Provide a valid task deadline date and time.",
        "Invalid deadline",
      );
      return;
    }
    if (selectedIds.length === 0) {
      workspace.notifyError(
        "Select at least one member to assign this task to.",
        "No assignees selected",
      );
      return;
    }

    const created = await workspace.run(
      async () => {
        const res = await api("/tasks", {
          method: "POST",
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
            deadline: isoDeadline,
            maxPoints: Number(maxPoints),
            autoAwardPoints,
            priority,
            assignToAll:
              selectedIds.length === assignees.length && assignees.length > 0,
            assigneeIds: selectedIds,
            notifyByEmail: true,
          }),
        });
        await onCreated();
        return res;
      },
      null,
      true,
    );

    if (created) {
      workspace.notifySuccess(
        `Assigned "${created.title}" to ${created.assigneeCount} member${created.assigneeCount === 1 ? "" : "s"}.`,
        "Task assigned",
      );
      setTitle("");
      setDescription("");
      setDeadlineLocal(toDatetimeLocalValue());
      setMaxPoints(50);
      setPriority("medium");
      setAutoAwardPoints(false);
      setSelectedIds([]);
      setAssigneeFilter("");
    }
  }

  return (
    <section className="tasks-panel" aria-label="Create and assign task">
      <PanelHeading
        title="Create & assign task"
        description="Configure deliverables, deadlines, and automatic or evaluated point allocation."
      />

      <form onSubmit={handleCreateTask}>
        <label htmlFor={titleId}>
          Task title
          <input
            id={titleId}
            type="text"
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Competitive benchmark slide deck"
          />
        </label>

        <label htmlFor={descId}>
          Task description & acceptance criteria
          <textarea
            id={descId}
            required
            rows={4}
            maxLength={10000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Outline expected deliverables, format, sources, and quality criteria…"
          />
        </label>

        <div className="tasks-form-grid-3">
          <label htmlFor={deadlineId}>
            Submission deadline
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

          <label htmlFor={priorityId}>
            Priority level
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
        </div>

        <InstantAllocationSwitch
          checked={autoAwardPoints}
          onChange={setAutoAwardPoints}
          description={
            autoAwardPoints
              ? `Checked ON: Completing on time immediately allocates ${maxPoints || 0} max points. Late submissions still route to evaluation.`
              : `Checked OFF: Submissions enter Completed · Waiting for evaluation so you can award 0–${maxPoints || 0} points by quality.`
          }
        />

        <fieldset className="tasks-assignee-fieldset">
          <div className="tasks-assignee-header">
            <div>
              <legend className="tasks-assignee-legend">
                Select recipients
                <span className="tasks-count-pill">
                  {selectedIds.length} of {assignees.length} selected
                </span>
              </legend>
              <p
                className="tasks-muted tasks-small"
                style={{ margin: "4px 0 0" }}
              >
                Email notification is always sent automatically to all assigned
                members.
              </p>
            </div>
            <div className="tasks-assignee-actions">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleSelectAll}
                disabled={
                  assignees.length === 0 ||
                  selectedIds.length === assignees.length
                }
              >
                Select all ({assignees.length})
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleClearAll}
                disabled={selectedIds.length === 0}
              >
                Clear all
              </Button>
            </div>
          </div>

          <AssigneePicker
            assignees={assignees}
            selectedIds={selectedIds}
            onToggle={toggleAssignee}
            searchable
            filterValue={assigneeFilter}
            onFilterChange={setAssigneeFilter}
          />
        </fieldset>

        <div className="tasks-form-actions">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={workspace.busy}
          >
            <PlusCircle size={15} aria-hidden="true" />
            Assign task
            {selectedIds.length > 0
              ? ` (${selectedIds.length} recipient${selectedIds.length === 1 ? "" : "s"})`
              : ""}
          </Button>
        </div>
      </form>
    </section>
  );
}
