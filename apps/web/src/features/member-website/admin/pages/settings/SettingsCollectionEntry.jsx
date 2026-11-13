import React from "react";
import { entryDirty, entryStatus, entryTitle } from "./settings-sections.js";
import SettingsEditorPanel from "./SettingsEditorPanel.jsx";

export default function SettingsCollectionEntry({
  editorKey,
  entry,
  workspace,
  isOwner,
}) {
  const { expanded, editors, toggleEntry } = workspace;

  return (
    <details
      className="content-entry"
      data-entry-key={editorKey}
      open={!!expanded[editorKey]}
    >
      <summary
        onClick={(event) => {
          event.preventDefault();
          toggleEntry(editorKey, entry);
        }}
      >
        <span>{entryTitle(entry)}</span>
        <span className="content-entry-status">
          {entryStatus(entry)}
          {editors[editorKey] && entryDirty(editors[editorKey])
            ? " · Unsaved changes"
            : ""}
        </span>
      </summary>
      {expanded[editorKey] && (
        <SettingsEditorPanel
          editorKey={editorKey}
          workspace={workspace}
          isOwner={isOwner}
        />
      )}
    </details>
  );
}
