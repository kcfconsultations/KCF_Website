import React from "react";

import ContentEntryEditor from "./ContentEntryEditor.jsx";

export default function ContentEditorPanel({ editorKey, workspace, isOwner }) {
  const { editors, section, media, patch, action, reload, history } = workspace;
  return editors[editorKey] ? (
    <ContentEntryEditor
      editor={editors[editorKey]}
      section={section}
      media={media}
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
