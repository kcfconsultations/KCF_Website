import React, { useId, useRef, useState } from "react";
import { AlertCircle, AlertTriangle, Trash2, X } from "lucide-react";
import { useNativeDialog } from "../hooks/useNativeDialog.js";
import { StatusPill } from "./StudentDossierModal.jsx";

const CONFIRM_WORD = "DELETE";

/**
 * Office-only single-record permanent deletion dialog.
 * Requires the user to type the exact word "DELETE" in a plain text input
 * (not a password field) before unlocking the permanent delete action.
 */
export default function DeleteRegistrationDialog({
  registration,
  onClose,
  onConfirm,
}) {
  const open = Boolean(registration);
  const dialogRef = useRef(null);
  const titleId = useId();
  const inputId = useId();
  const hintId = useId();

  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useNativeDialog(dialogRef, open);

  const isConfirmed = confirmText.trim() === CONFIRM_WORD;

  function resetAndClose() {
    if (deleting) return;
    setConfirmText("");
    setError("");
    onClose();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!registration || !isConfirmed || deleting) return;
    setDeleting(true);
    setError("");
    try {
      await onConfirm(registration);
      setConfirmText("");
      onClose();
    } catch (err) {
      setError(
        err?.message || "Could not delete this registration. Please try again.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={resetAndClose}
      data-component="delete-registration-dialog"
      className="kcf-event-dialog"
    >
      <div className="flex items-center justify-between gap-4 border-b border-red-500/25 bg-[#120b0d] px-6 py-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-red-500/35 bg-red-600/20 text-[#f87171]">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2
            id={titleId}
            className="ev-heading-font text-lg font-semibold text-[#fafafa]"
          >
            Permanently Delete Registration
          </h2>
        </div>
        <button
          type="button"
          disabled={deleting}
          onClick={() => dialogRef.current?.close()}
          aria-label="Close delete confirmation"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#94a3b8] hover:text-white disabled:opacity-40"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {registration ? (
        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {/* Record Summary */}
          <div className="rounded-xl border border-white/[0.08] bg-[var(--ev-dash-well)] p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-[var(--ev-dash-ink)]">
                  {registration.fullName}
                </p>
                <p className="ev-mono mt-0.5 text-xs text-[var(--ev-dash-muted)]">
                  {registration.rollNo} · {registration.shortCode} ·{" "}
                  {registration.domain}
                </p>
                <p className="mt-0.5 text-xs text-[#71717a]">
                  {registration.email}
                </p>
              </div>
              <StatusPill status={registration.status} />
            </div>
          </div>

          {/* Clear Permanent-Delete Instructions */}
          <div className="space-y-2 rounded-xl border border-red-500/30 bg-red-600/10 p-4 text-sm text-[#e2e8f0]">
            <p className="font-medium text-[#fca5a5]">
              This action is permanent and cannot be undone.
            </p>
            <ul className="list-disc space-y-1 pl-5 text-xs text-[#cbd5e1]">
              <li>
                This single registration record and all associated proctor
                evaluations will be permanently erased.
              </li>
              <li>
                The student&apos;s KIIT sign-in session remains intact, allowing
                them to submit a fresh registration if needed.
              </li>
              <li>This deletion will be logged in the KCF audit trail.</li>
            </ul>
          </div>

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-600/15 p-3.5 text-sm text-[#fca5a5]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          ) : null}

          {/* Typed Confirmation Input (plain text, NOT password) */}
          <div>
            <label
              htmlFor={inputId}
              className="block text-sm font-medium text-[var(--ev-dash-ink)]"
            >
              Confirm permanent deletion
            </label>
            <p id={hintId} className="mt-1 mb-2 text-xs text-[var(--ev-dash-muted)]">
              Type{" "}
              <strong className="ev-mono rounded border border-red-500/35 bg-red-600/15 px-1.5 py-0.5 text-[#fca5a5]">
                {CONFIRM_WORD}
              </strong>{" "}
              (in uppercase) in the box below to unlock the delete button.
            </p>
            <input
              id={inputId}
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={`Type ${CONFIRM_WORD} to confirm`}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-describedby={hintId}
              disabled={deleting}
              className="ev-field-input ev-mono"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              disabled={deleting}
              onClick={() => dialogRef.current?.close()}
              className="ev-btn-glass cursor-pointer rounded-full px-5 py-2 text-sm disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isConfirmed || deleting}
              data-part="confirm-delete-registration"
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-red-500/50 bg-[#b91c1c] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#991b1b] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>{deleting ? "Deleting..." : "Permanently Delete"}</span>
            </button>
          </div>
        </form>
      ) : null}
    </dialog>
  );
}
