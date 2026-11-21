import React from "react";

import { entryTitle } from "../content-sections.js";
import { resolveEntryState } from "../../../lib/entry-state.js";
import ContentEditorPanel from "../editor/ContentEditorPanel.jsx";
export default function ContentCollectionEntry({
  editorKey,
  entry,
  workspace,
  isOwner,
}) {
  const { expanded, editors, toggleEntry } = workspace;
  const state = resolveEntryState(entry, editors[editorKey]);
  return (
    <details
      className="content-entry"
      data-entry-key={editorKey}
      data-entry-state={state.visualState}
      open={!!expanded[editorKey]}
    >
      <summary
        onClick={(event) => {
          event.preventDefault();
          toggleEntry(editorKey, entry);
        }}
      >
        <span>{entryTitle(entry)}</span>
        <span
          className="content-entry-status"
          data-entry-state={state.visualState}
        >
          {state.label}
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
