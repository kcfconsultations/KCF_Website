import { useEffect } from "react";
import { requestConfirm } from "../../../../components/confirm.js";

import { entryDirty } from "../../../lib/editor-state.js";

export default function useSettingsLeaveGuard(editorRef, onLeaveGuard) {
  useEffect(() => {
    if (!onLeaveGuard) return;
    const pending = () =>
      Object.values(editorRef.current).some(
        (editor) => entryDirty(editor) || editor?.busy,
      );
    onLeaveGuard(() => {
      if (!pending()) return true;
      return requestConfirm({
        title: "Leave without saving?",
        message:
          "You have unsaved changes or a request in progress. Leave Settings and discard local edits?",
        confirmLabel: "Leave and discard",
        cancelLabel: "Cancel",
        tone: "danger",
      });
    });
    return () => onLeaveGuard(null);
  }, [editorRef, onLeaveGuard]);
}
