import React from "react";
import { entryTitle } from "../settings-sections.js";
import { resolveEntryState } from "../../../lib/entry-state.js";
import SettingsEditorPanel from "../editor/SettingsEditorPanel.jsx";

export default function SettingsCollectionEntry({
  editorKey,
  entry,
  workspace,
  isOwner,
}) {
  const { expanded, editors, toggleEntry } = workspace;
  const state = resolveEntryState(entry, editors[editorKey], {
    compactDeleted: true,
  });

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
        <SettingsEditorPanel
          editorKey={editorKey}
          editors={workspace.editors}
          section={workspace.section}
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
