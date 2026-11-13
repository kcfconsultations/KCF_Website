import React from "react";

export default function ContentEntryActions({
  entry,
  section,
  isOwner,
  locked,
  dirty,
  busy,
  historyLoading,
  onAction,
  onReload,
}) {
  return (
    <>
      {" "}
      <div className="admin-actions content-publish-actions">
        <button disabled={locked || dirty} onClick={() => onAction("publish")}>
          Publish saved revision
        </button>
        {!section.direct && (
          <button disabled={locked} onClick={() => onAction("unpublish")}>
            Unpublish
          </button>
        )}
        <button disabled={busy || historyLoading} onClick={onReload}>
          Reload saved entry
        </button>
      </div>
      {dirty && (
        <p className="content-help">
          Save your changes as a draft before publishing.
        </p>
      )}
      {!section.direct && !entry.deleted_at && (
        <div className="admin-actions content-lifecycle-actions">
          <span>Workspace management</span>
          <button
            disabled={busy}
            onClick={() =>
              onAction(entry.archived_at ? "unarchive" : "archive")
            }
          >
            {entry.archived_at ? "Restore from archive" : "Archive entry"}
          </button>
          {isOwner && (
            <button
              className="content-delete"
              disabled={busy}
              onClick={() => onAction("delete")}
            >
              Delete entry
            </button>
          )}
        </div>
      )}
      {!section.direct && entry.deleted_at && isOwner && (
        <div className="admin-actions content-lifecycle-actions">
          <span>Deleted entry options</span>
          <button
            disabled={busy}
            onClick={() => onAction("restore")}
          >
            Restore to workspace
          </button>
          <button
            className="content-delete"
            disabled={busy}
            onClick={() => onAction("delete")}
          >
            Delete permanently
          </button>
        </div>
      )}
    </>
  );
}
