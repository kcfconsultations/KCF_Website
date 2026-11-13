import { useEffect } from "react";
import { entryDirty } from "../settings-sections.js";

export default function useSettingsLeaveGuard(editorRef, onLeaveGuard) {
  useEffect(() => {
    if (!onLeaveGuard) return;
    onLeaveGuard(() =>
      Object.values(editorRef.current).some(
        (editor) => entryDirty(editor) || editor.busy,
      ),
    );
    return () => onLeaveGuard(null);
  }, [editorRef, onLeaveGuard]);
}
