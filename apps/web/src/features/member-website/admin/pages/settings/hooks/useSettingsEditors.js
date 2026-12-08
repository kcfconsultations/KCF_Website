import { loadEntries, loadRevisions } from "../settings-api.js";
import { useCallback, useRef, useState } from "react";
import { entryTitle } from "../settings-sections.js";
import { entryDirty } from "../../../lib/editor-state.js";
import { makeEditor } from "../settings-model.js";
import { performSettingsAction } from "../settings-api.js";
import { requestConfirm } from "../../../../components/confirm.js";
import { showToast } from "../../../../components/toast.js";

export default function useSettingsEditors({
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
    (key, partial) =>
      updateEditors((state) =>
        state[key]
          ? {
              ...state,
              [key]: { ...state[key], ...partial },
            }
          : state,
      ),
    [updateEditors],
  );

  const history = useCallback(
    async (key) => {
      const editor = editorRef.current[key];
      if (!editor?.entry.id || editor.historyLoading || editor.historyLoaded)
        return;
      patch(key, { historyLoading: true, historyError: "" });
      try {
        const revisions = await loadRevisions(editor.entry.id);
        if (editorRef.current[key]?.entry.version === editor.entry.version)
          patch(key, { revisions, historyLoaded: true });
      } catch (failure) {
        if (editorRef.current[key]?.entry.version === editor.entry.version) {
          patch(key, { historyError: failure.message });
          showToast({
            type: "error",
            title: "Revision history could not be loaded",
            message: failure.message,
          });
        }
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
          (k) => editorRef.current[k]?.entry?.id === entry.id,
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
    if (!editor || editor.busy) return;
    if (
      entryDirty(editor) &&
      !(await requestConfirm({
        title: "Discard unsaved changes?",
        message: "Discard unsaved changes and reload the latest saved setting?",
        confirmLabel: "Discard and reload",
        cancelLabel: "Cancel",
        tone: "danger",
      }))
    )
      return;
    patch(key, { busy: true, error: "" });
    try {
      const entries = await loadEntries(entriesUrl);
      const entry = entries.find((row) => row.id === editor.entry.id);
      if (!entry)
        throw new Error("Setting not found. Your local edits have been kept.");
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
    } finally {
      patch(key, { busy: false });
    }
  }

  async function action(key, operation, revisionId) {
    const editor = editorRef.current[key];
    if (!editor || editor.busy) return;
    if (["archive", "delete", "restore"].includes(operation)) {
      const title = entryTitle(editor.entry);
      const confirmed = await requestConfirm(
        operation === "delete"
          ? editor.entry.deleted_at
            ? {
                title: "Permanently delete setting?",
                message: `Permanently delete “${title}” from the database? This action cannot be undone.`,
                confirmLabel: "Delete permanently",
                cancelLabel: "Cancel",
                tone: "danger",
              }
            : {
                title: "Delete setting?",
                message: `Delete “${title}”? It will unpublish from the live website and move to the Deleted tab.`,
                confirmLabel: "Delete setting",
                cancelLabel: "Cancel",
                tone: "danger",
              }
          : operation === "restore"
            ? {
                title: "Restore setting?",
                message: `Restore “${title}” to the active workspace as an unpublished draft?`,
                confirmLabel: "Restore to workspace",
                cancelLabel: "Cancel",
                tone: "info",
              }
            : {
                title: "Archive setting?",
                message: `Archive “${title}”? It will unpublish from the live website and move to the Archived tab.`,
                confirmLabel: "Archive setting",
                cancelLabel: "Cancel",
                tone: "warning",
              },
      );
      if (!confirmed) return;
    }

    if (
      ["rollback", "unpublish"].includes(operation) &&
      entryDirty(editor) &&
      !(await requestConfirm({
        title: "Discard unsaved edits?",
        message: "This action discards this entry's unsaved edits. Continue?",
        confirmLabel: "Discard and continue",
        cancelLabel: "Cancel",
        tone: "danger",
      }))
    )
      return;

    patch(key, { busy: true, error: "", message: "" });
    const entry = structuredClone(editor.entry);
    try {
      const saved = await performSettingsAction(
        entry,
        operation,
        revisionId,
        entriesUrl,
      );

      if (saved?.permanentlyDeleted) {
        const message = "Setting permanently deleted from database.";
        onLifecycle(key, message);
        showToast({
          type: "info",
          title: "Permanently Deleted",
          message: "Setting removed from database.",
        });
        updateEditors((state) => {
          const next = { ...state };
          delete next[key];
          return next;
        });
        setRows((state) => state.filter((row) => row.id !== entry.id));
        return;
      }

      const message = {
        save: "Draft saved; publish to update the website",
        publish: "Latest saved revision published",
        unpublish: "Unpublished",
        rollback: "Revision restored and published",
        archive: "Setting archived and unpublished from the live website.",
        unarchive: "Setting restored to the active workspace",
        restore: "Setting restored to the active workspace",
        delete: "Setting deleted from website and moved to Deleted tab.",
      }[operation];

      const toastTitles = {
        save: "Draft Saved",
        publish: "Published Live",
        unpublish: "Unpublished",
        rollback: "Revision Restored",
        archive: "Setting Archived",
        unarchive: "Setting Restored",
        restore: "Setting Restored",
        delete: "Setting Deleted",
      };

      if (
        entry.type === "site-settings" &&
        ["publish", "unpublish", "rollback"].includes(operation) &&
        typeof window !== "undefined"
      ) {
        window.dispatchEvent(new Event("kcf:site-settings-updated"));
      }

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
