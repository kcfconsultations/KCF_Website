import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { AlertCircle, AlertTriangle, Info, X } from "lucide-react";
import Button from "./Button.jsx";
import { registerConfirmDispatcher } from "./confirm.js";

export default function ConfirmDialog() {
  const [activePrompt, setActivePrompt] = useState(null);
  const dialogRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const resolverRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  const settle = useCallback((confirmed) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
    setActivePrompt(null);
    if (resolve) {
      resolve(Boolean(confirmed));
    }
  }, []);

  const triggerConfirm = useCallback(
    ({
      title = "Confirm action",
      message = "",
      confirmLabel = "Confirm",
      cancelLabel = "Cancel",
      tone = "danger",
      resolve: externalResolve,
    } = {}) => {
      if (resolverRef.current) {
        resolverRef.current(false);
        resolverRef.current = null;
      }
      return new Promise((promiseResolve) => {
        resolverRef.current = (result) => {
          if (externalResolve) externalResolve(result);
          promiseResolve(result);
        };
        setActivePrompt({
          id: Date.now(),
          title,
          message,
          confirmLabel,
          cancelLabel,
          tone,
        });
      });
    },
    [],
  );

  useEffect(() => {
    registerConfirmDispatcher(triggerConfirm);
    const handleEvent = (event) => {
      if (event.detail) void triggerConfirm(event.detail);
    };
    window.addEventListener("kcf-member-confirm", handleEvent);
    return () => {
      registerConfirmDispatcher(null);
      window.removeEventListener("kcf-member-confirm", handleEvent);
      if (resolverRef.current) {
        resolverRef.current(false);
        resolverRef.current = null;
      }
    };
  }, [triggerConfirm]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !activePrompt) return;
    if (!dialog.open) {
      dialog.showModal();
    }
    cancelButtonRef.current?.focus();
  }, [activePrompt]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !activePrompt) return undefined;

    function isOutside(event) {
      if (event.clientX === 0 && event.clientY === 0) return false;
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    }

    let pointerStartedInside = false;
    function handlePointerDown(event) {
      pointerStartedInside = !isOutside(event);
    }
    function handleClick(event) {
      if (event.target !== dialog) return;
      if (!pointerStartedInside && isOutside(event)) {
        settle(false);
      }
      pointerStartedInside = false;
    }

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("click", handleClick);
    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("click", handleClick);
    };
  }, [activePrompt, settle]);

  if (!activePrompt) return null;

  const tone =
    activePrompt.tone === "warning"
      ? "warning"
      : activePrompt.tone === "info"
        ? "info"
        : "danger";
  const ToneIcon =
    tone === "danger"
      ? AlertTriangle
      : tone === "warning"
        ? AlertCircle
        : Info;

  return (
    <dialog
      ref={dialogRef}
      className={`member-dialog member-confirm-dialog member-confirm-${tone}`}
      data-component="confirm-dialog"
      data-tone={tone}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.stopPropagation();
      }}
      onClose={(event) => {
        event.stopPropagation();
        settle(false);
      }}
      {...{ closedby: "closerequest" }}
    >
      <div className="member-confirm-header">
        <div
          className={`member-confirm-icon member-confirm-icon-${tone}`}
          aria-hidden="true"
        >
          <ToneIcon size={18} strokeWidth={2.2} />
        </div>
        <div className="member-confirm-copy">
          <h2 id={titleId} className="member-confirm-title">
            {activePrompt.title}
          </h2>
          <p id={descriptionId} className="member-confirm-message">
            {activePrompt.message}
          </p>
        </div>
        <button
          type="button"
          className="member-dialog-close member-confirm-close"
          aria-label="Close confirmation dialog"
          onClick={() => settle(false)}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="member-confirm-actions" data-part="confirm-actions">
        <Button
          ref={cancelButtonRef}
          type="button"
          data-part="confirm-cancel"
          autoFocus
          onClick={() => settle(false)}
        >
          {activePrompt.cancelLabel || "Cancel"}
        </Button>
        <Button
          type="button"
          variant={tone === "danger" ? "danger" : "primary"}
          className={
            tone === "danger"
              ? "member-confirm-submit-danger"
              : "member-confirm-submit"
          }
          data-part="confirm-accept"
          onClick={() => settle(true)}
        >
          {activePrompt.confirmLabel || "Confirm"}
        </Button>
      </div>
    </dialog>
  );
}
