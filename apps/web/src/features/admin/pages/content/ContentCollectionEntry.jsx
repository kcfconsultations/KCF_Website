import React from "react";

import { entryDirty, entryStatus, entryTitle } from "./content-sections.js";
import ContentEditorPanel from "./ContentEditorPanel.jsx";
export default function ContentCollectionEntry({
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
          {entry.payload.needsReview ? " · Needs review" : ""}
          {editors[editorKey] && entryDirty(editors[editorKey])
            ? " · Unsaved changes"
            : ""}
        </span>
      </summary>
      {expanded[editorKey] && (
        <ContentEditorPanel
          editorKey={editorKey}
          workspace={workspace}
          isOwner={isOwner}
        />
      )}
    </details>
  );
}
