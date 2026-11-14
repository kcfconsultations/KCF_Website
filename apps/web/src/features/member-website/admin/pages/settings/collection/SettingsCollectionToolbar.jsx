import React from "react";
import { Plus } from "lucide-react";
import { recordView } from "../settings-model.js";

export default function SettingsCollectionToolbar({ workspace, isOwner }) {
  const { records, view, selectView, creating, addEntry, section } = workspace;

  return (
    <div className="content-collection-toolbar">
      <div
        className="admin-actions content-view-switch"
        role="group"
        aria-label="Collection view"
      >
        {["active", "archived", ...(isOwner ? ["deleted"] : [])].map(
          (filter) => (
            <button
              key={filter}
              aria-pressed={view === filter}
              onClick={() => selectView(filter)}
            >
              {
                {
                  active: "Active",
                  archived: "Archived",
                  deleted: "Deleted",
                }[filter]
              }{" "}
              (
              {
                records.filter(({ entry }) => recordView(entry) === filter)
                  .length
              }
              )
            </button>
          ),
        )}
      </div>

      {view === "active" && (
        <button
          className="admin-primary inline-flex items-center gap-1.5"
          disabled={creating}
          onClick={() => void addEntry()}
        >
          <Plus size={15} aria-hidden="true" />
          Add {section.singular || "node"}
        </button>
      )}
    </div>
  );
}
