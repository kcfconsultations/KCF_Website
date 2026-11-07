import React, { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
  Archive,
  Award,
  ClipboardList,
  Edit3,
  ExternalLink,
  PlusCircle,
  Search,
  Users,
  Zap,
} from "lucide-react";
import { api } from "../../../../shared/api/client.js";
import TaskModalDialog from "../../components/TaskModalDialog.jsx";
import {
  formatIstDateTime,
  fromDatetimeLocalValue,
  getStatusBadge,
  toDatetimeLocalValue,
} from "../../utils/formatters.js";

export default function ManageTasksPage({ workspace }) {
  const switchDescId = useId();
  const [assignees, setAssignees] = useState([]);
  const [tasks, setTasks] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  // Create form state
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

  // Detail modal state
  const [detailTask, setDetailTask] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Edit modal state
  const [editingTask, setEditingTask] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDeadlineLocal, setEditDeadlineLocal] = useState("");
  const [editMaxPoints, setEditMaxPoints] = useState(50);
  const [editPriority, setEditPriority] = useState("medium");
  const [editAutoAward, setEditAutoAward] = useState(false);
  const [editAddIds, setEditAddIds] = useState([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [memberRows, taskRows] = await Promise.all([
        api("/tasks/assignees"),
        api(`/tasks/managed${showArchived ? "?archived=true" : ""}`),
      ]);
      setAssignees(memberRows);
      setTasks(taskRows);
    } catch (e) {
      workspace.setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [showArchived, workspace]);

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, [loadData]);

  const filteredAssignees = useMemo(() => {
    const q = assigneeFilter.trim().toLowerCase();
    if (!q) return assignees;
    return assignees.filter(
      (a) =>
        (a.name || "").toLowerCase().includes(q) ||
        (a.email || "").toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q),
    );
  }, [assignees, assigneeFilter]);

  const filteredTasks = useMemo(() => {
    if (!tasks) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        (t.creator_name || "").toLowerCase().includes(q),
    );
  }, [tasks, searchQuery]);

  function toggleAssignee(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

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
      workspace.setError("Provide a valid task deadline date and time.");
      return;
    }
    if (selectedIds.length === 0) {
      workspace.setError(
        "Select at least one member to assign this task to.",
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
        await loadData();
        return res;
      },
      null,
      true,
    );

    if (created) {
      workspace.setMessage(
        `Assigned "${created.title}" to ${created.assigneeCount} member${created.assigneeCount === 1 ? "" : "s"}.`,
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

  async function openTaskDetail(taskId) {
    setDetailLoading(true);
    setDetailTask({ id: taskId, title: "Loading…", assignments: [] });
    try {
      setDetailTask(await api(`/tasks/managed/${taskId}`));
    } catch (e) {
      workspace.setError(e.message);
      setDetailTask(null);
    } finally {
      setDetailLoading(false);
    }
  }

  function openEditModal(task) {
    setEditingTask(task);
    setEditTitle(task.title);
    setEditDescription(task.description);
    setEditDeadlineLocal(toDatetimeLocalValue(task.deadline));
    setEditMaxPoints(task.max_points);
    setEditPriority(task.priority);
    setEditAutoAward(Boolean(task.auto_award_points));
    setEditAddIds([]);
  }

  async function handleSaveEdit(event) {
    event.preventDefault();
    if (!editingTask) return;
    const isoDeadline = fromDatetimeLocalValue(editDeadlineLocal);
    if (!isoDeadline) {
      workspace.setError("Provide a valid deadline.");
      return;
    }

    const updated = await workspace.run(
      async () => {
        const res = await api(`/tasks/${editingTask.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            title: editTitle.trim(),
            description: editDescription.trim(),
            deadline: isoDeadline,
            maxPoints: Number(editMaxPoints),
            priority: editPriority,
            autoAwardPoints: editAutoAward,
            ...(editAddIds.length > 0 ? { addAssigneeIds: editAddIds } : {}),
          }),
        });
        await loadData();
        return res;
      },
      "Task updated",
      true,
    );

    if (updated) setEditingTask(null);
  }

  async function handleArchiveToggle(task) {
    const nextArchived = !task.archived_at;
    await workspace.run(
      async () => {
        await api(`/tasks/${task.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            archived: nextArchived,
            cancelPending: nextArchived,
          }),
        });
        await loadData();
      },
      nextArchived
        ? "Task archived and open assignments cancelled"
        : "Task restored",
      true,
    );
  }

  return (
    <div className="tasks-manage-layout">
      <section className="tasks-panel" aria-label="Create and assign task">
        <div className="tasks-panel-heading">
          <div>
            <h2>Create & assign task</h2>
            <p className="tasks-muted">
              Configure deliverables, deadlines, and automatic or evaluated
              point allocation.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateTask}>
          <label>
            Task title
            <input
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Competitive benchmark slide deck"
            />
          </label>

          <label>
            Task description & acceptance criteria
            <textarea
              required
              rows={4}
              maxLength={10000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline expected deliverables, format, sources, and quality criteria…"
            />
          </label>

          <div className="tasks-form-grid-3">
            <label>
              Submission deadline
              <input
                type="datetime-local"
                required
                value={deadlineLocal}
                onChange={(e) => setDeadlineLocal(e.target.value)}
              />
            </label>

            <label>
              Max points
              <input
                type="number"
                required
                min={1}
                max={10000}
                value={maxPoints}
                onChange={(e) => setMaxPoints(e.target.value)}
              />
            </label>

            <label>
              Priority level
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="low">Low priority</option>
                <option value="medium">Medium priority</option>
                <option value="high">High priority</option>
              </select>
            </label>
          </div>

          <div className="tasks-switch-card">
            <div>
              <label htmlFor={`${switchDescId}-create`} style={{ margin: 0 }}>
                Instant point allocation
              </label>
              <span id={switchDescId}>
                {autoAwardPoints
                  ? `Checked ON: Completing on time immediately allocates ${maxPoints || 0} max points. Late submissions still route to evaluation.`
                  : `Checked OFF: Submissions enter Completed · Waiting for evaluation so you can award 0–${maxPoints || 0} points by quality.`}
              </span>
            </div>
            <input
              id={`${switchDescId}-create`}
              type="checkbox"
              aria-describedby={switchDescId}
              checked={autoAwardPoints}
              onChange={(e) => setAutoAwardPoints(e.target.checked)}
            />
          </div>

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
                  Email notification is always sent automatically to all assigned members.
                </p>
              </div>
              <div className="tasks-assignee-actions">
                <button
                  type="button"
                  className="tasks-secondary tasks-btn-sm"
                  onClick={handleSelectAll}
                  disabled={
                    assignees.length === 0 ||
                    selectedIds.length === assignees.length
                  }
                >
                  Select all ({assignees.length})
                </button>
                <button
                  type="button"
                  className="tasks-secondary tasks-btn-sm"
                  onClick={handleClearAll}
                  disabled={selectedIds.length === 0}
                >
                  Clear all
                </button>
              </div>
            </div>

            <div className="tasks-assignee-picker">
              <label className="tasks-search tasks-assignee-search">
                <Search size={15} aria-hidden="true" />
                <span className="tasks-sr-only">Filter members</span>
                <input
                  type="search"
                  placeholder="Filter members by name, email, or role…"
                  value={assigneeFilter}
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  onChange={(e) => setAssigneeFilter(e.target.value)}
                />
              </label>

              <div
                className="tasks-assignee-list"
                role="group"
                aria-label="Members selection list"
              >
                {filteredAssignees.length === 0 ? (
                  <p
                    className="tasks-muted tasks-small"
                    style={{ padding: "12px", gridColumn: "1 / -1", margin: 0 }}
                  >
                    No members match &ldquo;{assigneeFilter}&rdquo;
                  </p>
                ) : (
                  filteredAssignees.map((member) => {
                    const isSelected = selectedIds.includes(member.id);
                    return (
                      <label
                        key={member.id}
                        className={`tasks-assignee-option ${isSelected ? "is-selected" : ""}`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleAssignee(member.id)}
                        />
                        <span className="tasks-assignee-meta">
                          <strong className="tasks-assignee-name">
                            {member.name || member.email}
                          </strong>
                          {member.name && (
                            <small className="tasks-assignee-email">
                              {member.email}
                            </small>
                          )}
                        </span>
                        <span className="tasks-badge tasks-assignee-role">
                          {member.role}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          </fieldset>

          <div className="tasks-form-actions">
            <button
              type="submit"
              className="tasks-primary tasks-btn-lg"
              disabled={workspace.busy}
            >
              <PlusCircle size={15} aria-hidden="true" />
              Assign task
              {selectedIds.length > 0
                ? ` (${selectedIds.length} recipient${selectedIds.length === 1 ? "" : "s"})`
                : ""}
            </button>
          </div>
        </form>
      </section>

      <section className="tasks-panel" aria-label="Managed tasks list">
        <div className="tasks-panel-heading">
          <div>
            <h2>Managed tasks ({tasks ? tasks.length : 0})</h2>
            <p className="tasks-muted">
              Track completion rates, manage active deadlines, review assignments,
              or archive completed tasks.
            </p>
          </div>
        </div>

        <div className="tasks-toolbar">
          <label className="tasks-search">
            <Search size={15} aria-hidden="true" />
            <span className="tasks-sr-only">Search managed tasks</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search created tasks…"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
            />
          </label>

          <label className="tasks-checkbox-inline" style={{ margin: 0 }}>
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
            />
            <span>Include archived</span>
          </label>
        </div>

        {loading ? (
          <div className="tasks-loading">
            <span className="tasks-loading-dot" /> Loading managed tasks…
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="tasks-empty">
            <ClipboardList size={26} aria-hidden="true" />
            <h3>No tasks found</h3>
            <p>
              Use the assignment form to publish your first task to KCF members.
            </p>
          </div>
        ) : (
          <ul className="tasks-cards">
            {filteredTasks.map((task) => {
              const total = Number(task.total_assignees || 0);
              const completed = Number(task.completed_count || 0);
              const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

              return (
                <li key={task.id} className="tasks-card">
                  <div className="tasks-card-top">
                    <div className="tasks-badge-row">
                      <span
                        className={`tasks-badge ${task.auto_award_points ? "tone-instant" : "tone-eval"}`}
                      >
                        {task.auto_award_points ? (
                          <>
                            <Zap size={12} aria-hidden="true" /> Instant
                            allocation
                          </>
                        ) : (
                          <>
                            <Award size={12} aria-hidden="true" /> Evaluatory
                            review
                          </>
                        )}
                      </span>
                      <span className={`tasks-badge priority-${task.priority}`}>
                        {task.priority} priority
                      </span>
                      {task.pending_evaluation_count > 0 && (
                        <span className="tasks-badge tone-warning">
                          {task.pending_evaluation_count} waiting review
                        </span>
                      )}
                      {task.overdue_count > 0 && (
                        <span className="tasks-badge tone-danger">
                          {task.overdue_count} overdue
                        </span>
                      )}
                      {task.archived_at && (
                        <span className="tasks-badge">Archived</span>
                      )}
                    </div>

                    <div className="tasks-points-box">
                      <strong>Max {task.max_points} pts</strong>
                    </div>
                  </div>

                  <h2>{task.title}</h2>
                  <p className="tasks-card-meta">
                    Deadline:{" "}
                    <strong>{formatIstDateTime(task.deadline)}</strong> ·
                    Created by{" "}
                    <strong>{task.creator_name || task.creator_email}</strong>
                  </p>
                  <p className="tasks-description">{task.description}</p>

                  <div className="tasks-progress-track" aria-hidden="true">
                    <div
                      className="tasks-progress-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <small className="tasks-muted">
                    {completed} of {total} completed ({pct}%)
                    {task.late_count > 0
                      ? ` · ${task.late_count} late submission${task.late_count === 1 ? "" : "s"}`
                      : ""}
                  </small>

                  <div className="tasks-card-footer">
                    <button
                      type="button"
                      onClick={() => void openTaskDetail(task.id)}
                    >
                      <Users size={14} aria-hidden="true" />
                      View assignees ({total})
                    </button>

                    {task.can_manage && (
                      <div className="tasks-badge-row">
                        <button
                          type="button"
                          onClick={() => openEditModal(task)}
                        >
                          <Edit3 size={14} aria-hidden="true" />
                          Edit / extend
                        </button>
                        <button
                          type="button"
                          className="tasks-danger"
                          disabled={workspace.busy}
                          onClick={() => void handleArchiveToggle(task)}
                        >
                          <Archive size={14} aria-hidden="true" />
                          {task.archived_at ? "Restore" : "Archive"}
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <TaskModalDialog
        open={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        title={detailTask?.title || "Task assignees"}
        subtitle={
          detailTask?.deadline
            ? `Deadline: ${formatIstDateTime(detailTask.deadline)} · Max ${detailTask.max_points} pts`
            : undefined
        }
        wide
      >
        {detailLoading ? (
          <p className="tasks-muted">Loading assignee progress…</p>
        ) : detailTask?.assignments?.length ? (
          <ul className="tasks-ledger-list">
            {detailTask.assignments.map((a) => {
              const st = getStatusBadge(a.status, a.is_late, a.late_fallback);
              const links = Array.isArray(a.submission_links)
                ? a.submission_links
                : [];
              return (
                <li key={a.assignment_id} className="tasks-ledger-item">
                  <div>
                    <strong>{a.assignee_name || a.assignee_email}</strong>
                    <small className="tasks-muted">
                      {a.assignee_email} · {a.assignee_role}
                      {a.submitted_at
                        ? ` · Submitted ${formatIstDateTime(a.submitted_at)}`
                        : ""}
                    </small>
                    {a.submission_note && (
                      <p className="tasks-ledger-note">{a.submission_note}</p>
                    )}
                    {links.length > 0 && (
                      <ul className="tasks-link-pills">
                        {links.map((lnk, idx) => (
                          <li key={`${lnk.url}-${idx}`}>
                            <a
                              href={lnk.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {lnk.label}{" "}
                              <ExternalLink size={11} aria-hidden="true" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="tasks-badge-row">
                    <span className={`tasks-badge tone-${st.tone}`}>
                      {st.label}
                    </span>
                    {a.awarded_points !== null &&
                      a.awarded_points !== undefined && (
                        <span className="tasks-points-pill">
                          {a.awarded_points} pts
                        </span>
                      )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="tasks-muted">No assignees recorded for this task.</p>
        )}
      </TaskModalDialog>

      <TaskModalDialog
        open={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        title="Edit task & deadline"
        subtitle={editingTask?.title}
      >
        {editingTask && (
          <form onSubmit={handleSaveEdit}>
            <label>
              Task title
              <input
                type="text"
                required
                maxLength={200}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            </label>
            <label>
              Description
              <textarea
                required
                rows={4}
                maxLength={10000}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
              />
            </label>
            <div className="tasks-form-grid">
              <label>
                Deadline
                <input
                  type="datetime-local"
                  required
                  value={editDeadlineLocal}
                  onChange={(e) => setEditDeadlineLocal(e.target.value)}
                />
              </label>
              <label>
                Max points
                <input
                  type="number"
                  required
                  min={1}
                  max={10000}
                  value={editMaxPoints}
                  onChange={(e) => setEditMaxPoints(e.target.value)}
                />
              </label>
            </div>
            <label>
              Priority
              <select
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value)}
              >
                <option value="low">Low priority</option>
                <option value="medium">Medium priority</option>
                <option value="high">High priority</option>
              </select>
            </label>
            <div className="tasks-switch-card">
              <div>
                <label htmlFor={`${switchDescId}-edit`} style={{ margin: 0 }}>
                  Instant point allocation
                </label>
                <span id={`${switchDescId}-edit-hint`}>
                  Toggle whether on-time completions auto-allocate max points or
                  wait for evaluation.
                </span>
              </div>
              <input
                id={`${switchDescId}-edit`}
                type="checkbox"
                aria-describedby={`${switchDescId}-edit-hint`}
                checked={editAutoAward}
                onChange={(e) => setEditAutoAward(e.target.checked)}
              />
            </div>

            <fieldset>
              <legend>Add additional assignees (optional)</legend>
              <div className="tasks-assignee-picker">
                <div className="tasks-assignee-list">
                  {assignees.map((m) => (
                    <label key={m.id} className="tasks-assignee-option">
                      <input
                        type="checkbox"
                        checked={editAddIds.includes(m.id)}
                        onChange={() =>
                          setEditAddIds((prev) =>
                            prev.includes(m.id)
                              ? prev.filter((x) => x !== m.id)
                              : [...prev, m.id],
                          )
                        }
                      />
                      <span>{m.name || m.email}</span>
                      <small>{m.role}</small>
                    </label>
                  ))}
                </div>
              </div>
            </fieldset>

            <div className="tasks-dialog-actions">
              <button type="button" onClick={() => setEditingTask(null)}>
                Cancel
              </button>
              <button
                type="submit"
                className="tasks-primary"
                disabled={workspace.busy}
              >
                Save changes
              </button>
            </div>
          </form>
        )}
      </TaskModalDialog>
    </div>
  );
}
