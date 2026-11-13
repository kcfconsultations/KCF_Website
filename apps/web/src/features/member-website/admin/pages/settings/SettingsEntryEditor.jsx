import React from "react";
import SettingsEntryForm from "./SettingsEntryForm.jsx";
import SettingsEntryActions from "./SettingsEntryActions.jsx";
import SettingsRevisionHistory from "./SettingsRevisionHistory.jsx";
import { entryDirty, entryChanged, entryStatus } from "./settings-sections.js";

export default function SettingsEntryEditor({
  editor,
  section,
  isOwner,
  onChange,
  onAction,
  onReload,
  onHistory,
}) {
  const { entry, busy, error, message, historyLoading } = editor;
  const dirty = entryDirty(editor);
  const changed = entryChanged(editor);
  const isSiteSettings = entry.type === "site-settings";
  const inactive = Boolean(entry.archived_at || entry.deleted_at);
  const locked = busy || inactive || (isSiteSettings && !isOwner);

  return (
    <div className="content-entry-editor" aria-busy={busy || historyLoading}>
      <div
        className="member-editor-header flex items-center justify-between py-2.5 px-3.5 mb-4 bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg select-none"
        style={{ cursor: "default" }}
      >
        <div
          className="flex items-center gap-2 select-text"
          style={{ cursor: "default" }}
        >
          <span
            className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--member-muted)] select-none"
            style={{ cursor: "default" }}
          >
            slug:
          </span>
          <span
            className="text-xs font-mono font-medium text-[var(--member-ink)] select-text bg-[var(--member-surface)] px-2 py-0.5 rounded border border-[var(--member-line)]"
            style={{ cursor: "default" }}
          >
            {entry.slug || "(auto-generated)"}
          </span>
        </div>
        <div style={{ cursor: "default" }}>
          <span className="content-editor-state" style={{ cursor: "default" }}>
            {entryStatus(entry)}
            {dirty ? " · Unsaved changes" : ""}
          </span>
        </div>
      </div>

      {isSiteSettings && section.key !== "event" && (
        <p className="content-help">
          Shared settings revision across Social links and Footer.
        </p>
      )}
      {isSiteSettings && !isOwner && <p>Only owners can change these settings.</p>}
      {entry.archived_at && !entry.deleted_at && (
        <p className="content-help">
          Archived for everyone and unpublished from the live site. Restore from
          the archive to return to the active workspace.
        </p>
      )}
      {entry.deleted_at && (
        <p className="content-help">
          Deleted from website and moved to this tab. Owners can restore this
          entry to the active workspace or delete it permanently from the
          database.
        </p>
      )}
      {error && (
        <p role="alert" className="admin-error">
          {error}
        </p>
      )}
      {message && <p role="status" className="sr-only">{message}</p>}

      <SettingsEntryForm
        entry={entry}
        section={section}
        locked={locked}
        changed={changed}
        onChange={onChange}
        onAction={onAction}
      />

      {entry.id && (
        <>
          <SettingsEntryActions
            entry={entry}
            section={section}
            isOwner={isOwner}
            locked={locked}
            dirty={dirty}
            busy={busy}
            historyLoading={historyLoading}
            onAction={onAction}
            onReload={onReload}
          />
          <SettingsRevisionHistory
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
