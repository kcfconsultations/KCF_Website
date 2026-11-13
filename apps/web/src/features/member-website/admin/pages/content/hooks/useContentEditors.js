import { api } from "../../../../../../shared/api/client.js";
import React, { useCallback, useRef, useState } from "react";

import { entryDirty, entryTitle } from "../content-sections.js";
import { makeEditor } from "../editor-model.js";
import { performContentAction } from "../content-api.js";
import { showToast } from "../../../../components/toast.js";

export default function useContentEditors({
  mounted,
  entriesUrl,
  setRows,
  onLifecycle,
}) {
  const [editors, setEditors] = useState({});
  const editorRef = useRef({});
  const updateEditors = useCallback(
    (fn) => {
      editorRef.current = fn(editorRef.current);
      if (mounted.current) setEditors(editorRef.current);
    },
    [mounted],
  );
  const patch = useCallback(
    (key, values) =>
      updateEditors((state) => ({
        ...state,
        [key]: { ...state[key], ...values },
      })),
    [updateEditors],
  );

  const history = useCallback(
    async (key) => {
      const editor = editorRef.current[key];
      if (!editor?.entry.id || editor.historyLoading || editor.historyLoaded)
        return;
      patch(key, { historyLoading: true, historyError: "" });
      try {
        const revisions = await api(
          `/admin/content/${editor.entry.id}/revisions`,
        );
        if (editorRef.current[key]?.entry.version === editor.entry.version)
          patch(key, { revisions, historyLoaded: true });
      } catch (failure) {
        if (editorRef.current[key]?.entry.version === editor.entry.version)
          patch(key, { historyError: failure.message });
      } finally {
        if (editorRef.current[key]?.entry.version === editor.entry.version)
          patch(key, { historyLoading: false });
      }
    },
    [patch],
  );
  const openEditor = useCallback(
    (entry, knownKey) => {
      const key =
        knownKey ||
        Object.keys(editorRef.current).find(
          (key) => editorRef.current[key].entry.id === entry.id,
        ) ||
        entry.id;
      if (!editorRef.current[key])
        updateEditors((state) => ({ ...state, [key]: makeEditor(entry) }));
      void history(key);
      return key;
    },
    [history, updateEditors],
  );
  async function reload(key) {
    const editor = editorRef.current[key];
    if (
      entryDirty(editor) &&
      !window.confirm(
        "Discard this entry's unsaved changes and reload its latest saved revision?",
      )
    )
      return;
    patch(key, { busy: true, error: "" });
    try {
      const entries = await api(entriesUrl);
      const entry = entries.find((row) => row.id === editor.entry.id);
      if (!entry)
        throw new Error("Entry not found. Your local edits have been kept.");
      setRows(entries);
      updateEditors((state) => ({
        ...state,
        [key]: { ...makeEditor(entry), busy: true },
      }));
      await history(key);
    } catch (failure) {
      showToast({
        type: "error",
        title: "Action Failed",
        message: failure.message,
      });
      patch(key, { error: failure.message });
    } finally {
      patch(key, { busy: false });
    }
  }

  async function action(key, operation, revisionId) {
    const editor = editorRef.current[key];
    if (editor.busy) return;
    if (
      ["archive", "delete", "restore"].includes(operation) &&
      !window.confirm(
        operation === "delete"
          ? editor.entry.deleted_at
            ? `Permanently delete “${entryTitle(editor.entry)}” from the database? This action cannot be undone and will permanently erase all revision history.`
            : `Delete “${entryTitle(editor.entry)}”? It will unpublish from the live website and move to the Deleted tab. Any unsaved edits in this entry will be discarded.`
          : operation === "restore"
            ? `Restore “${entryTitle(editor.entry)}” to the active workspace as an unpublished draft?`
            : `Archive “${entryTitle(editor.entry)}” for everyone? It will unpublish from the live website and move to the Archived tab. Any unsaved edits in this entry will be discarded.`,
      )
    )
      return;
    if (
      ["rollback", "unpublish"].includes(operation) &&
      entryDirty(editor) &&
      !window.confirm(
        "This action discards this entry's unsaved edits. Continue?",
      )
    )
      return;
    patch(key, { busy: true, error: "", message: "" });
    const entry = structuredClone(editor.entry);
    try {
      const saved = await performContentAction(
        entry,
        operation,
        revisionId,
        entriesUrl,
      );
      if (saved?.permanentlyDeleted) {
        const message = "Entry permanently deleted from database.";
        onLifecycle(key, message);
        showToast({
          type: "error",
          title: "Permanently Deleted",
          message: "Entry removed from database.",
        });
        updateEditors((state) => {
          const next = { ...state };
          delete next[key];
          return next;
        });
        setRows((state) => state.filter((row) => row.id !== entry.id));
        return;
      }
      // Replace only the affected editor. Other panels may contain unsaved work.
      const message = {
        save: "Draft saved; publish to update the website",
        publish: "Latest saved revision published",
        unpublish: "Unpublished",
        rollback: "Revision restored and published",
        archive:
          "Entry archived and unpublished from the live website.",
        unarchive: "Entry restored to the active workspace",
        restore: "Entry restored to the active workspace",
        delete: "Entry deleted from website and moved to Deleted tab.",
      }[operation];

      const toastTitles = {
        save: "Draft Saved",
        publish: "Published Live",
        unpublish: "Unpublished",
        rollback: "Revision Restored",
        archive: "Entry Archived",
        unarchive: "Entry Restored",
        restore: "Entry Restored",
        delete: "Entry Deleted",
      };

      showToast({
        type: ["delete", "archive"].includes(operation) ? "info" : "success",
        title: toastTitles[operation] || "Success",
        message,
      });

      if (["archive", "unarchive", "delete", "restore"].includes(operation)) {
        onLifecycle(key, message);
      }
      updateEditors((state) => ({
        ...state,
        [key]: { ...makeEditor(saved), busy: true, message },
      }));
      setRows((state) => [
        ...state.filter((row) => row.id !== saved.id),
        saved,
      ]);
      await history(key);
    } catch (failure) {
      showToast({
        type: "error",
        title: "Action Failed",
        message: failure.message,
      });
      patch(key, {
        error:
          failure.message +
          " Your local edits have been kept. Reload saved entry if the server version has changed.",
      });
    } finally {
      patch(key, { busy: false });
    }
  }

  return {
    editors,
    editorRef,
    updateEditors,
    patch,
    history,
    openEditor,
    reload,
    action,
  };
}
