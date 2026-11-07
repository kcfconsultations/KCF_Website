import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

export default function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  wide = false,
  children,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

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
    function handleDialogClick(event) {
      if (event.target !== dialog) return;
      if (event.clientX === 0 && event.clientY === 0) return;
      const rect = dialog.getBoundingClientRect();
      const clickedOutside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom;
      if (clickedOutside) {
        dialog.close();
      }
    }
    dialog.addEventListener("click", handleDialogClick);
    return () => dialog.removeEventListener("click", handleDialogClick);
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={`member-dialog${wide ? " member-dialog-wide" : ""}`}
      aria-labelledby={titleId}
      onClose={onClose}
      {...{ closedby: "any" }}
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
          onClick={() => dialogRef.current?.close()}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="member-dialog-body">{children}</div>
    </dialog>
  );
}
