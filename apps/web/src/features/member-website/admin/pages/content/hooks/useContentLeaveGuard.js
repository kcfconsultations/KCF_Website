import { useEffect } from "react";
import { requestConfirm } from "../../../../components/confirm.js";

import { entryDirty } from "../../../lib/editor-state.js";

export default function useContentLeaveGuard(editorRef, onLeaveGuard) {
  // Protect native reload/close and browser Back/Forward; shell links use the same guard.
  useEffect(() => {
    const pending = () =>
      Object.values(editorRef.current).some(
        (editor) => entryDirty(editor) || editor.busy,
      );
    const confirmLeave = () => {
      if (!pending()) return true;
      return requestConfirm({
        title: "Leave without saving?",
        message:
          "You have unsaved changes or a request in progress. Leave Content and discard local edits?",
        confirmLabel: "Leave and discard",
        cancelLabel: "Cancel",
        tone: "danger",
      });
    };
    onLeaveGuard(confirmLeave);
    const beforeUnload = (event) => {
      if (pending()) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    const currentIndex = window.history.state?.idx;
    let restoring = false;
    let allowTraverse = false;
    // Intercept traversal before the router receives popstate where supported.
    const navigation = window.navigation;
    const navigate = (event) => {
      if (allowTraverse) {
        allowTraverse = false;
        return;
      }
      if (
        event.navigationType === "traverse" &&
        event.destination.sameDocument &&
        event.cancelable &&
        pending()
      ) {
        event.preventDefault();
        const destinationKey = event.destination.key;
        void Promise.resolve(confirmLeave()).then((confirmed) => {
          if (confirmed && destinationKey && navigation?.traverseTo) {
            allowTraverse = true;
            navigation.traverseTo(destinationKey);
          }
        });
      }
    };
    const popstate = (event) => {
      if (restoring) {
        restoring = false;
        event.stopImmediatePropagation();
        return;
      }
      if (pending()) {
        event.stopImmediatePropagation();
        const delta = currentIndex - event.state?.idx;
        if (Number.isFinite(delta) && delta !== 0) {
          restoring = true;
          window.history.go(delta);
        }
        void Promise.resolve(confirmLeave()).then((confirmed) => {
          if (confirmed && Number.isFinite(delta) && delta !== 0) {
            restoring = true;
            window.history.go(-delta);
          }
        });
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    if (navigation) navigation.addEventListener("navigate", navigate);
    else window.addEventListener("popstate", popstate, true);
    return () => {
      onLeaveGuard(null);
      window.removeEventListener("beforeunload", beforeUnload);
      window.removeEventListener("popstate", popstate, true);
      navigation?.removeEventListener("navigate", navigate);
    };
  }, [editorRef, onLeaveGuard]);
}
