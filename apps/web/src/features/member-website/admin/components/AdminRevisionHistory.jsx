import React from "react";

import { revisionPerson, revisionAction } from "../lib/revision-format.js";
import { resolveRevisionVisualState } from "../lib/entry-state.js";

function revisionStatusLabel(status) {
  if (status === "draft") return "Saved draft (unpublished)";
  if (status === "published") return "Published";
  if (status === "unpublished" || status === "archived") return "Unpublished";
  return status;
}

export default function AdminRevisionHistory({
  editor,
  isOwner,
  locked,
  inactive,
  onChange,
  onAction,
  onHistory,
}) {
  const { entry, revisions, historyLoading, busy } = editor;
  return (
    <details className="content-history">
      <summary>Revision history</summary>
      <p className="content-help">
        An immutable record of saved work. Each version keeps its writer and
        publication attribution.
      </p>
      {historyLoading ? (
        <p>Loading revision history…</p>
      ) : (
        <>
          {editor.historyError && (
            <div role="alert" className="member-load-error admin-load-error">
              <strong>Revision history could not be loaded</strong>
              <p>{editor.historyError}</p>
              <button type="button" onClick={onHistory}>
                Retry history
              </button>
            </div>
          )}
          {revisions.map((revision) => {
            const revisionState = resolveRevisionVisualState(revision.status);
            return (
              <details key={revision.id} data-entry-state={revisionState}>
                <summary>
                  Version {revision.version} ·{" "}
                  <span
                    className="revision-status-pill"
                    data-entry-state={revisionState}
                  >
                    {revisionStatusLabel(revision.status)}
                  </span>{" "}
                  · {new Date(revision.created_at).toLocaleString()}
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
                {isOwner && !inactive && (
                  <button
                    disabled={busy}
                    onClick={() => onAction("rollback", revision.id)}
                  >
                    Restore and publish
                  </button>
                )}
              </details>
            );
          })}
        </>
      )}
    </details>
  );
}
