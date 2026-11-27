import React from "react";
import useSettingsWorkspace from "./hooks/useSettingsWorkspace.js";
import SettingsNavigation from "./SettingsNavigation.jsx";
import SettingsEditorPanel from "./editor/SettingsEditorPanel.jsx";
import SettingsCollection from "./collection/SettingsCollection.jsx";
import { sectionDescriptions } from "./section-presentation.js";

export default function SettingsPage({ isOwner, onLeaveGuard }) {
  const workspace = useSettingsWorkspace({ isOwner, onLeaveGuard });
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
      <SettingsNavigation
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
            <strong>Settings data could not be loaded</strong>
            <p>{error}</p>
            <button type="button" onClick={() => void load()}>
              Try loading again
            </button>
          </div>
        )}
        {loading ? (
          <p>Loading settings…</p>
        ) : error && !rows.length ? null : (
          <>
            {section.direct ? (
              directEntry ? (
                <SettingsEditorPanel
                  editorKey={directEntry.id}
                  editors={workspace.editors}
                  section={workspace.section}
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
                    Retry loading settings
                  </button>
                </p>
              )
            ) : (
              <SettingsCollection workspace={workspace} isOwner={isOwner} />
            )}
          </>
        )}
      </section>
    </div>
  );
}
