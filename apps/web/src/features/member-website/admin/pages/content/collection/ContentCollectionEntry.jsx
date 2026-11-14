import React from "react";

import { entryStatus, entryTitle } from "../content-sections.js";
import { entryDirty } from "../../../lib/editor-state.js";
import ContentEditorPanel from "../editor/ContentEditorPanel.jsx";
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
          {editors[editorKey] && entryDirty(editors[editorKey])
            ? " · Unsaved changes"
            : ""}
        </span>
      </summary>
      {expanded[editorKey] && (
        <ContentEditorPanel
          editorKey={editorKey}
          editors={workspace.editors}
          section={workspace.section}
          media={workspace.media}
          rows={workspace.rows}
          patch={workspace.patch}
          action={workspace.action}
          reload={workspace.reload}
          history={workspace.history}
          isOwner={isOwner}
        />
      )}
    </details>
  );
}
