import React from "react";
import SettingsEntryEditor from "./SettingsEntryEditor.jsx";

export default function SettingsEditorPanel({ editorKey, workspace, isOwner }) {
  const { editors, section, patch, action, reload, history } = workspace;

  return editors[editorKey] ? (
    <SettingsEntryEditor
      editor={editors[editorKey]}
      section={section}
      isOwner={isOwner}
      onChange={(entry) => patch(editorKey, { entry, message: "" })}
      onAction={(operation, revisionId) =>
        void action(editorKey, operation, revisionId)
      }
      onReload={() => void reload(editorKey)}
      onHistory={() => void history(editorKey)}
    />
  ) : (
    <p>Loading settings…</p>
  );
}
