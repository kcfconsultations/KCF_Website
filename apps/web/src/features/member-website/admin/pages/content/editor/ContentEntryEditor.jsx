import ContentEntryForm from "./ContentEntryForm.jsx";
import ContentEntryActions from "../../../components/AdminEntryActions.jsx";
import ContentRevisionHistory from "../../../components/AdminRevisionHistory.jsx";
import React from "react";

import { entryChanged } from "../../../lib/editor-state.js";
import { resolveEntryState } from "../../../lib/entry-state.js";

export default function ContentEntryEditor({
  editor,
  section,
  media,
  teams = [],
  existingSlugs = new Set(),
  isOwner,
  onChange,
  onAction,
  onReload,
  onHistory,
}) {
  const { entry, busy, historyLoading } = editor;
  const state = resolveEntryState(entry, editor);
  const { dirty, visualState, baseState, label } = state;
  const changed = entryChanged(editor);
  const inactive = Boolean(entry.archived_at || entry.deleted_at);
  const locked = busy || inactive;
  return (
    <div
      className="content-entry-editor"
      data-entry-state={visualState}
      aria-busy={busy || historyLoading}
    >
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
          <span
            className="content-editor-state"
            data-entry-state={visualState}
            style={{ cursor: "default" }}
          >
            {label}
          </span>
        </div>
      </div>
      {baseState === "saved-unpublished" && (
        <p
          className="content-help content-state-note"
          data-entry-state="saved-unpublished"
        >
          Saved in the workspace as an unpublished draft. Publish saved revision
          when ready to update the live site.
        </p>
      )}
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
      <ContentEntryForm
        entry={entry}
        section={section}
        media={media}
        teams={teams}
        existingSlugs={existingSlugs}
        locked={locked}
        changed={changed}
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
