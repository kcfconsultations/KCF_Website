import React from "react";
import ContentFields from "./ContentFields";
import {
  entryDirty,
  entryStatus,
  mergeSection,
  sectionFields,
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
  const locked = busy || (settings && !owner);
  return (
    <div className="content-entry-editor" aria-busy={busy || historyLoading}>
      <p>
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
          <button type="submit">Save draft</button>
        </fieldset>
      </form>
      {entry.id && (
        <>
          <div className="admin-actions">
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
          {dirty && <p>Save your changes as a draft before publishing.</p>}
          <details className="content-history">
            <summary>Revision history</summary>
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
                    </summary>
                    <pre>{JSON.stringify(revision.payload, null, 2)}</pre>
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
                    {owner && (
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
