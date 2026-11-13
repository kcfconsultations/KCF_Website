import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ClipboardList } from "lucide-react";
import { api } from "../../../../../shared/api/client.js";
import EmptyState from "../../../components/EmptyState.jsx";
import LoadingState from "../../../components/LoadingState.jsx";
import LoadFailureState from "../../../components/LoadFailureState.jsx";
import PanelHeading from "../../../components/PanelHeading.jsx";
import SearchField from "../../../components/SearchField.jsx";
import CreateTaskForm from "./CreateTaskForm.jsx";
import EditTaskModal from "./EditTaskModal.jsx";
import ManagedTaskCard from "./ManagedTaskCard.jsx";
import TaskAssigneesModal from "./TaskAssigneesModal.jsx";

export default function ManageTasksPage({ workspace }) {
  const { clearLoadError, notifyError, reportLoadError } = workspace;
  const [assignees, setAssignees] = useState([]);
  const [tasks, setTasks] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const [detailTask, setDetailTask] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    clearLoadError();
    try {
      const [memberRows, taskRows] = await Promise.all([
        api("/tasks/assignees"),
        api(`/tasks/managed${showArchived ? "?archived=true" : ""}`),
      ]);
      setAssignees(memberRows);
      setTasks(taskRows);
    } catch (e) {
      reportLoadError(e, "Task-management data could not be loaded");
    } finally {
      setLoading(false);
    }
  }, [showArchived, clearLoadError, reportLoadError]);

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, [loadData]);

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

  async function openTaskDetail(taskId) {
    setDetailLoading(true);
    setDetailTask({ id: taskId, title: "Loading…", assignments: [] });
    try {
      setDetailTask(await api(`/tasks/managed/${taskId}`));
    } catch (e) {
      notifyError(e.message, "Task details could not be loaded");
      setDetailTask(null);
    } finally {
      setDetailLoading(false);
    }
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

  if (!loading && !tasks && workspace.loadError) {
    return (
      <LoadFailureState
        title="Task-management data is unavailable"
        onRetry={() => void loadData()}
      />
    );
  }

  return (
    <div className="tasks-manage-layout">
      <CreateTaskForm
        assignees={assignees}
        workspace={workspace}
        onCreated={loadData}
      />

      <section className="tasks-panel" aria-label="Managed tasks list">
        <PanelHeading
          title={`Managed tasks (${tasks ? tasks.length : 0})`}
          description="Track completion rates, manage active deadlines, review assignments, or archive completed tasks."
        />

        <div className="tasks-toolbar">
          <SearchField
            label="Search managed tasks"
            placeholder="Search created tasks…"
            value={searchQuery}
            onChange={setSearchQuery}
          />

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
          <LoadingState>Loading managed tasks…</LoadingState>
        ) : filteredTasks.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No tasks found">
            Use the assignment form to publish your first task to KCF members.
          </EmptyState>
        ) : (
          <ul className="tasks-cards">
            {filteredTasks.map((task) => (
              <ManagedTaskCard
                key={task.id}
                task={task}
                busy={workspace.busy}
                onViewAssignees={(id) => void openTaskDetail(id)}
                onEdit={setEditingTask}
                onToggleArchive={(t) => void handleArchiveToggle(t)}
              />
            ))}
          </ul>
        )}
      </section>

      <TaskAssigneesModal
        task={detailTask}
        loading={detailLoading}
        onClose={() => setDetailTask(null)}
      />

      <EditTaskModal
        key={editingTask?.id || "closed"}
        task={editingTask}
        assignees={assignees}
        workspace={workspace}
        onClose={() => setEditingTask(null)}
        onSaved={loadData}
      />
    </div>
  );
}
