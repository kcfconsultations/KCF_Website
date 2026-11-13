import React from "react";

import ContentEntryEditor from "./ContentEntryEditor.jsx";

export default function ContentEditorPanel({ editorKey, workspace, isOwner }) {
  const { editors, section, media, rows = [], patch, action, reload, history } = workspace;
  const teams = rows.filter((r) => r.type === "team" && !r.deleted_at);
  const existingSlugs = new Set(
    rows.filter((r) => r.type === section.type && !r.deleted_at).map((r) => r.slug),
  );

  return editors[editorKey] ? (
    <ContentEntryEditor
      editor={editors[editorKey]}
      section={section}
      media={media}
      teams={teams}
      existingSlugs={existingSlugs}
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
