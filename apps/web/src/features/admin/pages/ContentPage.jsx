import React from "react";

import useContentWorkspace from "../content/hooks/useContentWorkspace.js";
import ContentNavigation from "../content/ContentNavigation.jsx";
import ContentEditorPanel from "../content/ContentEditorPanel.jsx";
import ContentCollection from "../content/ContentCollection.jsx";
import { sectionDescriptions } from "../content/section-presentation.js";
export default function ContentPage({ owner, onLeaveGuard }) {
  const workspace = useContentWorkspace({ owner, onLeaveGuard });
  const {
    sectionKey,
    section,
    creating,
    selectSection,
    error,
    loading,
    rows,
    load,
    directEntry,
  } = workspace;
  return (
    <div className="admin-content content-workspace">
      <ContentNavigation
        sectionKey={sectionKey}
        creating={creating}
        onSelect={selectSection}
      />
      <section className="content-settings-panel" aria-label={section.label}>
        <div className="content-section-heading">
          <h2>{section.label}</h2>
          <p>{sectionDescriptions[section.key]}</p>
        </div>
        {error && (
          <p role="alert" className="admin-error">
            {error}
          </p>
        )}
        {loading ? (
          <p>Loading content…</p>
        ) : error && !rows.length ? (
          <button onClick={() => void load()}>Retry loading content</button>
        ) : (
          <>
            {section.direct ? (
              directEntry ? (
                <ContentEditorPanel
                  editorKey={directEntry.id}
                  workspace={workspace}
                  owner={owner}
                />
              ) : (
                <p>
                  Settings are unavailable.{" "}
                  <button onClick={() => void load()}>
                    Retry loading content
                  </button>
                </p>
              )
            ) : (
              <>
                <ContentCollection workspace={workspace} owner={owner} />
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
