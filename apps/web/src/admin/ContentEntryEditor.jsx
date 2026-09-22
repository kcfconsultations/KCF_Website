import React from "react";
import ContentFields from "./ContentFields";
import {
  entryDirty,
  entryStatus,
  mergeSection,
  sectionFields,
  revisionPerson,
  revisionAction,
} from "./content-sections";

export default function ContentEntryEditor({
  editor,
  section,
  media,
  owner,
  onChange,
  onAction,
  onReload,
  onHistory,
}) {
  const { entry, revisions, busy, error, message, historyLoading } = editor;
  const dirty = entryDirty(editor);
  const settings = entry.type === "site-settings";
  const inactive = Boolean(entry.archived_at || entry.deleted_at);
  const locked = busy || inactive || (settings && !owner);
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
      {settings && !owner && <p>Only owners can change these settings.</p>}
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
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onAction("save");
        }}
      >
        <fieldset disabled={locked} className="content-edit-fields">
          <legend>Current settings</legend>
          {!section.direct && (
            <>
              <label>
                Slug
                <input
                  value={entry.slug}
                  disabled={!!entry.id}
                  required
                  pattern="[a-z0-9][a-z0-9-]*"
                  onChange={(event) =>
                    onChange({ ...entry, slug: event.target.value })
                  }
                />
              </label>
              <label>
                Order
                <input
                  type="number"
                  min={0}
                  value={entry.order}
                  onChange={(event) =>
                    onChange({ ...entry, order: Number(event.target.value) })
                  }
                />
              </label>
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={entry.enabled}
                  onChange={(event) =>
                    onChange({ ...entry, enabled: event.target.checked })
                  }
                />
                Enabled in published website
              </label>
            </>
          )}
          <ContentFields
            value={
              settings
                ? sectionFields(entry.payload, section.key)
                : entry.payload
            }
            media={media}
            onChange={(payload) =>
              onChange({
                ...entry,
                payload: settings
                  ? mergeSection(entry.payload, payload)
                  : payload,
              })
            }
          />
          <button className="admin-primary" type="submit">
            Save draft
          </button>
        </fieldset>
      </form>
      {entry.id && (
        <>
          <div className="admin-actions content-publish-actions">
            <button
              disabled={locked || dirty}
              onClick={() => onAction("publish")}
            >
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
              {owner && (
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
          <details className="content-history">
            <summary>Revision history</summary>
            <p className="content-help">
              An immutable record of saved work. Each version keeps its writer
              and publication attribution.
            </p>
            {historyLoading ? (
              <p>Loading revision history…</p>
            ) : (
              <>
                {editor.historyError && (
                  <>
                    <p role="alert">{editor.historyError}</p>
                    <button onClick={onHistory}>Retry history</button>
                  </>
                )}
                {revisions.map((revision) => (
                  <details key={revision.id}>
                    <summary>
                      Version {revision.version} · {revision.status} ·{" "}
                      {new Date(revision.created_at).toLocaleString()}
                      <span className="revision-attribution">
                        Written by{" "}
                        {revisionPerson(revision.author_email, revision.author)}
                        {revision.published_at && (
                          <>
                            {" "}
                            · Published by{" "}
                            {revisionPerson(
                              revision.publisher_email,
                              revision.publisher,
                            )}
                          </>
                        )}
                      </span>
                    </summary>
                    <p className="revision-attribution">
                      {revisionAction(revision.action)} by{" "}
                      {revisionPerson(revision.actor_email, revision.actor)}
                      {revision.source_version && (
                        <> · Based on version {revision.source_version}</>
                      )}
                      {revision.published_at && (
                        <>
                          {" "}
                          · Published{" "}
                          {new Date(revision.published_at).toLocaleString()}
                        </>
                      )}
                    </p>
                    <details className="revision-data">
                      <summary>View saved content</summary>
                      <pre>{JSON.stringify(revision.payload, null, 2)}</pre>
                    </details>
                    <button
                      disabled={locked}
                      onClick={() =>
                        onChange({
                          ...entry,
                          payload: structuredClone(revision.payload),
                          order: revision.ordering,
                          enabled: revision.enabled,
                        })
                      }
                    >
                      Load into editor
                    </button>
                    {owner && !inactive && (
                      <button
                        disabled={busy}
                        onClick={() => onAction("rollback", revision.id)}
                      >
                        Restore and publish
                      </button>
                    )}
                  </details>
                ))}
              </>
            )}
          </details>
        </>
      )}
    </div>
  );
}
