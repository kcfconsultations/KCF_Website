import ContentEntryForm from "./ContentEntryForm.jsx";
import ContentEntryActions from "./ContentEntryActions.jsx";
import ContentRevisionHistory from "./ContentRevisionHistory.jsx";
import React from "react";

import { entryDirty, entryStatus } from "./content-sections.js";

export default function ContentEntryEditor({
  editor,
  section,
  media,
  isOwner,
  onChange,
  onAction,
  onReload,
  onHistory,
}) {
  const { entry, busy, error, message, historyLoading } = editor;
  const dirty = entryDirty(editor);
  const settings = entry.type === "site-settings";
  const inactive = Boolean(entry.archived_at || entry.deleted_at);
  const locked = busy || inactive || (settings && !isOwner);
  return (
    <div className="content-entry-editor" aria-busy={busy || historyLoading}>
      <p className="content-editor-state">
        {entryStatus(entry)}
        {dirty ? " · Unsaved changes" : ""}
      </p>
      {settings && (
        <p className="content-help">
          Social links, Footer, and Join the event share one settings revision.
          Saving or publishing includes changes across these three settings.
          Restoring a revision restores all three.
        </p>
      )}
      {settings && !isOwner && <p>Only owners can change these settings.</p>}
      {entry.archived_at && !entry.deleted_at && (
        <p className="content-help">
          Archived for everyone. Published website content is unchanged. Restore
          from the archive to edit.
        </p>
      )}
      {entry.deleted_at && (
        <p className="content-help">
          Deleted from the website and workspace. Revision history is retained
          and read-only.
        </p>
      )}
      {error && (
        <p role="alert" className="admin-error">
          {error}
        </p>
      )}
      <p role="status">{message}</p>
      <ContentEntryForm
        entry={entry}
        section={section}
        media={media}
        locked={locked}
        settings={settings}
        onChange={onChange}
        onAction={onAction}
      />
      {entry.id && (
        <>
          <ContentEntryActions
            entry={entry}
            section={section}
            isOwner={isOwner}
            locked={locked}
            dirty={dirty}
            busy={busy}
            historyLoading={historyLoading}
            onAction={onAction}
            onReload={onReload}
          />{" "}
          <ContentRevisionHistory
            editor={editor}
            isOwner={isOwner}
            locked={locked}
            inactive={inactive}
            onChange={onChange}
            onAction={onAction}
            onHistory={onHistory}
          />
        </>
      )}
    </div>
  );
}
