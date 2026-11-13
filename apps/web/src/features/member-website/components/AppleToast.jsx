import React, { useState, useEffect, useCallback, useRef } from "react";
import { Check, AlertCircle, Info } from "lucide-react";
import { registerToastDispatcher } from "./toast.js";

export default function AppleToast() {
  const [activeToast, setActiveToast] = useState(null);
  const [animatingOut, setAnimatingOut] = useState(false);
  const dismissTimer = useRef(null);

  const dismiss = useCallback(() => {
    if (dismissTimer.current) clearTimeout(dismissTimer.current);
    setAnimatingOut(true);
    dismissTimer.current = setTimeout(() => {
      setActiveToast(null);
      setAnimatingOut(false);
      dismissTimer.current = null;
    }, 250);
  }, []);

  const triggerToast = useCallback(
    ({ type = "success", title, message }) => {
      if (dismissTimer.current) {
        clearTimeout(dismissTimer.current);
        dismissTimer.current = null;
      }
      setActiveToast({
        id: Date.now(),
        type,
        title: title || (type === "error" ? "Action Failed" : "Success"),
        message,
      });
      setAnimatingOut(false);
    },
    [],
  );

  useEffect(() => {
    registerToastDispatcher(triggerToast);
    const handleEvent = (e) => {
      if (e.detail) triggerToast(e.detail);
    };
    window.addEventListener("kcf-apple-toast", handleEvent);
    return () => {
      registerToastDispatcher(null);
      window.removeEventListener("kcf-apple-toast", handleEvent);
      if (dismissTimer.current) clearTimeout(dismissTimer.current);
    };
  }, [triggerToast]);

  useEffect(() => {
    if (!activeToast || animatingOut) return;
    const timer = setTimeout(() => {
      dismiss();
    }, activeToast.type === "error" ? 6000 : 3500);
    return () => clearTimeout(timer);
  }, [activeToast, animatingOut, dismiss]);

  if (!activeToast) return null;

  const isSuccess = activeToast.type === "success";
  const isError = activeToast.type === "error";
  const tone = isSuccess ? "success" : isError ? "error" : "info";

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      aria-atomic="true"
      className={`member-toast-region ${animatingOut ? "is-leaving" : ""}`}
    >
      <div
        className={`member-toast member-toast-${tone}`}
        data-component="workspace-toast"
        data-tone={tone}
      >
        <div className="member-toast-icon" aria-hidden="true">
          {isSuccess ? (
            <Check size={15} strokeWidth={2.5} />
          ) : isError ? (
            <AlertCircle size={15} strokeWidth={2.5} />
          ) : (
            <Info size={15} strokeWidth={2.5} />
          )}
        </div>

        <div className="member-toast-copy">
          <strong>{activeToast.title}</strong>
          {activeToast.message && (
            <span>{activeToast.message}</span>
          )}
        </div>

        <button
          type="button"
          onClick={dismiss}
          className="member-toast-dismiss"
          aria-label="Dismiss notification"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
