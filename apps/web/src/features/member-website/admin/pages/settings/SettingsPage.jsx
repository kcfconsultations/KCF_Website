import React from "react";
import useSettingsWorkspace from "./hooks/useSettingsWorkspace.js";
import SettingsNavigation from "./SettingsNavigation.jsx";
import SettingsEditorPanel from "./SettingsEditorPanel.jsx";
import SettingsCollection from "./SettingsCollection.jsx";
import { sectionDescriptions } from "./settings-sections.js";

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
          <p role="alert" className="admin-error">
            {error}
          </p>
        )}
        {loading ? (
          <p>Loading settings…</p>
        ) : error && !rows.length ? (
          <button onClick={() => void load()}>Retry loading settings</button>
        ) : (
          <>
            {section.direct ? (
              directEntry ? (
                <SettingsEditorPanel
                  editorKey={directEntry.id}
                  workspace={workspace}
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
