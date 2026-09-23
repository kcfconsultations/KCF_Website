import { useEffect } from "react";
import { entryDirty } from "../content-sections.js";

export default function useContentLeaveGuard(editorRef, onLeaveGuard) {
  // Protect native reload/close and browser Back/Forward; shell links use the same guard.
  useEffect(() => {
    const pending = () =>
      Object.values(editorRef.current).some(
        (editor) => entryDirty(editor) || editor.busy,
      );
    const confirmLeave = () =>
      !pending() ||
      window.confirm(
        "You have unsaved changes or a request in progress. Leave Content and discard local edits?",
      );
    onLeaveGuard(confirmLeave);
    const beforeUnload = (event) => {
      if (pending()) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    const currentIndex = window.history.state?.idx;
    let restoring = false;
    // Intercept traversal before the router receives popstate where supported.
    const navigation = window.navigation;
    const navigate = (event) => {
      if (
        event.navigationType === "traverse" &&
        event.destination.sameDocument &&
        event.cancelable &&
        !confirmLeave()
      )
        event.preventDefault();
    };
    const popstate = (event) => {
      if (restoring) {
        restoring = false;
        event.stopImmediatePropagation();
        return;
      }
      if (!confirmLeave()) {
        event.stopImmediatePropagation();
        const delta = currentIndex - event.state?.idx;
        if (Number.isFinite(delta) && delta !== 0) {
          restoring = true;
          window.history.go(delta);
        }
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
