import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

export default function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  wide = false,
  children,
  beforeClose,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const closeGuard = useRef(beforeClose);
  const pendingClose = useRef(false);
  useEffect(() => {
    closeGuard.current = beforeClose;
  }, [beforeClose]);

  function evaluateCloseGuard() {
    if (!closeGuard.current) return true;
    if (pendingClose.current) return false;
    const result = closeGuard.current();
    if (result && typeof result.then === "function") {
      pendingClose.current = true;
      void result
        .then((confirmed) => {
          if (confirmed) dialogRef.current?.close();
        })
        .finally(() => {
          pendingClose.current = false;
        });
      return false;
    }
    return Boolean(result);
  }

  function requestClose() {
    if (!evaluateCloseGuard()) return;
    dialogRef.current?.close();
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    let pointerStartedInside = false;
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
    function handlePointerDown(event) {
      pointerStartedInside = !isOutside(event);
    }
    function handleDialogClick(event) {
      if (event.target !== dialog) return;
      if (!pointerStartedInside && isOutside(event)) {
        if (evaluateCloseGuard()) dialog.close();
      }
      pointerStartedInside = false;
    }
    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("click", handleDialogClick);
    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("click", handleDialogClick);
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={`member-dialog${wide ? " member-dialog-wide" : ""}`}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        if (!evaluateCloseGuard()) event.preventDefault();
      }}
      {...{ closedby: "closerequest" }}
    >
      <div className="member-dialog-header">
        <div>
          <h2 id={titleId}>{title}</h2>
          {subtitle && <p className="member-muted">{subtitle}</p>}
        </div>
        <button
          type="button"
          className="member-dialog-close"
          aria-label="Close dialog"
          onClick={requestClose}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="member-dialog-body">{children}</div>
    </dialog>
  );
}
