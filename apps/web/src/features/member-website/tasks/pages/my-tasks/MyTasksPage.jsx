import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { api } from "../../../../../shared/api/client.js";
import EmptyState from "../../../components/EmptyState.jsx";
import FilterPills from "../../../components/FilterPills.jsx";
import LoadingState from "../../../components/LoadingState.jsx";
import LoadFailureState from "../../../components/LoadFailureState.jsx";
import SearchField from "../../../components/SearchField.jsx";
import AssignmentCard from "./AssignmentCard.jsx";
import SubmitDeliverableModal from "./SubmitDeliverableModal.jsx";

const FILTERS = [
  ["all", "All assigned"],
  ["action", "Action needed"],
  ["waiting", "Waiting evaluation"],
  ["completed", "Completed"],
];

export default function MyTasksPage({ workspace }) {
  const { clearLoadError, reportLoadError } = workspace;
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeModal, setActiveModal] = useState(null);

  const openSubmitModal = useCallback((assignment) => {
    setActiveModal({ assignment, openedAt: Date.now() });
  }, []);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    clearLoadError();
    try {
      const rows = await api("/tasks/my-assignments");
      setItems(rows);
    } catch (e) {
      reportLoadError(e, "Your assigned tasks could not be loaded");
    } finally {
      setLoading(false);
    }
  }, [clearLoadError, reportLoadError]);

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

  return (
    <div className="tasks-my-list">
      <div className="tasks-toolbar">
        <FilterPills
          label="Filter assigned tasks"
          options={FILTERS}
          value={filter}
          onChange={setFilter}
        />

        <SearchField
          label="Search my tasks"
          placeholder="Search title, description, coordinator…"
          value={query}
          onChange={setQuery}
        />
      </div>

      {loading ? (
        <LoadingState>Loading your tasks…</LoadingState>
      ) : !items && workspace.loadError ? (
        <LoadFailureState
          title="Your assigned tasks are unavailable"
          onRetry={() => void loadAssignments()}
        />
      ) : filteredItems.length === 0 ? (
        <EmptyState icon={CheckCircle2} title="No matching tasks">
          {items?.length
            ? "Try switching the status filter or clearing your search query."
            : "Tasks assigned to you by KCF coordinators or leadership will appear here."}
        </EmptyState>
      ) : (
        <ul className="tasks-cards">
          {filteredItems.map((item) => (
            <AssignmentCard
              key={item.assignment_id}
              item={item}
              onOpenSubmit={openSubmitModal}
            />
          ))}
        </ul>
      )}

      <SubmitDeliverableModal
        key={
          activeModal
            ? `${activeModal.assignment.assignment_id}-${activeModal.openedAt}`
            : "closed"
        }
        assignment={activeModal?.assignment || null}
        openedAt={activeModal?.openedAt || 0}
        onClose={() => setActiveModal(null)}
        onSubmitted={loadAssignments}
        workspace={workspace}
      />
    </div>
  );
}
