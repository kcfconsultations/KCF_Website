import React from "react";
import SearchField from "../../../components/SearchField.jsx";
import AdminToolbar from "../../components/AdminToolbar.jsx";
import SettingsCollectionToolbar from "./SettingsCollectionToolbar.jsx";
import SettingsCollectionEntry from "./SettingsCollectionEntry.jsx";

export default function SettingsCollection({ workspace, isOwner }) {
  const { query, setQuery, section, visibleRecords, view, workspaceMessage } =
    workspace;

  return (
    <div className="content-collection space-y-4">
      <AdminToolbar>
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder={`Search ${section.label?.toLowerCase() || "hotspots"}…`}
        />
        <SettingsCollectionToolbar workspace={workspace} isOwner={isOwner} />
      </AdminToolbar>

      {workspaceMessage && (
        <p className="admin-status" role="status">
          {workspaceMessage}
        </p>
      )}

      {visibleRecords.length === 0 ? (
        <p className="content-empty">
          No {section.label?.toLowerCase()} found in the {view} view.
        </p>
      ) : (
        <div className="content-entry-list space-y-2">
          {visibleRecords.map(({ key: editorKey, entry }) => (
            <SettingsCollectionEntry
              key={editorKey}
              editorKey={editorKey}
              entry={entry}
              workspace={workspace}
              isOwner={isOwner}
            />
          ))}
        </div>
      )}
    </div>
  );
}
