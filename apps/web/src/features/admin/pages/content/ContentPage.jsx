import React from "react";

import useContentWorkspace from "./hooks/useContentWorkspace.js";
import ContentNavigation from "./ContentNavigation.jsx";
import ContentEditorPanel from "./ContentEditorPanel.jsx";
import ContentCollection from "./ContentCollection.jsx";
import { sectionDescriptions } from "./section-presentation.js";
export default function ContentPage({ isOwner, onLeaveGuard }) {
  const workspace = useContentWorkspace({ isOwner, onLeaveGuard });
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
                  isOwner={isOwner}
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
                <ContentCollection workspace={workspace} isOwner={isOwner} />
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
