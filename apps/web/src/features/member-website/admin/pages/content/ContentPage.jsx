import React from "react";
import MemberCreateDialog from "./forms/member/MemberCreateDialog.jsx";

import useContentWorkspace from "./hooks/useContentWorkspace.js";
import ContentNavigation from "./ContentNavigation.jsx";
import ContentEditorPanel from "./editor/ContentEditorPanel.jsx";
import ContentCollection from "./collection/ContentCollection.jsx";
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
      {workspace.memberModalKey && (
        <MemberCreateDialog workspace={workspace} isOwner={isOwner} />
      )}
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
          <div role="alert" className="member-load-error admin-load-error">
            <strong>Content data could not be loaded</strong>
            <p>{error}</p>
            <button type="button" onClick={() => void load()}>
              Try loading again
            </button>
          </div>
        )}
        {loading ? (
          <p>Loading content…</p>
        ) : error && !rows.length ? null : (
          <>
            {section.direct ? (
              directEntry ? (
                <ContentEditorPanel
                  editorKey={directEntry.id}
                  editors={workspace.editors}
                  section={workspace.section}
                  media={workspace.media}
                  rows={workspace.rows}
                  patch={workspace.patch}
                  action={workspace.action}
                  reload={workspace.reload}
                  history={workspace.history}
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
