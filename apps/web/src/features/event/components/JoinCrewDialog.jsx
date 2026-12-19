import React, { useId, useRef } from "react";
import { ArrowUpRight, ClipboardList, MessageCircle, X } from "lucide-react";
import { RECRUITMENT_BRAND } from "../data/recruitment.data.js";
import { useNativeDialog } from "../hooks/useNativeDialog.js";

/**
 * Native <dialog> modal presenting the two external recruitment links:
 * 1. Official Google Form for registration
 * 2. Official WhatsApp Group for event updates
 */
export default function JoinCrewDialog({ open, onClose }) {
  const dialogRef = useRef(null);
  const idPrefix = useId();
  const titleId = `${idPrefix}-title`;

  useNativeDialog(dialogRef, open);

  function handleDialogClose() {
    const dialog = dialogRef.current;
    if (dialog) dialog.returnValue = "";
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      data-component="event-join-dialog"
      data-view="join"
      className="kcf-event-dialog"
    >
      {/* Subtle top crimson accent hairline matching JoinKcfSection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#ED2338]/85 to-transparent"
      />

      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] bg-[#0D0D0D] px-6 py-5">
        <div>
          <span className="ev-mono block text-[11px] font-medium tracking-[0.16em] text-[#ED2338] uppercase">
            Recruitment Access
          </span>
          <h2
            id={titleId}
            className="ev-heading-font mt-1 text-2xl font-medium tracking-tight text-[#F0EDE5]"
          >
            Join the <span className="text-[#ED2338]">KCF</span> crew.
          </h2>
        </div>

        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close recruitment links"
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/[0.1] bg-white/[0.04] text-[#777777] transition-colors hover:border-[#ED2338]/40 hover:text-[#F0EDE5]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Body */}
      <div className="space-y-4 overflow-y-auto px-6 py-6">
        {/* Step 01: Google Form Registration */}
        <div
          data-part="join-google-form-card"
          className="rounded-xl border border-white/[0.09] bg-[#0D0D0D] p-5 shadow-[inset_0_1px_0_rgba(240,237,229,0.04)]"
        >
          <div className="flex items-start gap-3.5">
            <span
              aria-hidden="true"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#ED2338]/35 bg-[#ED2338]/12 text-[#ED2338]"
            >
              <ClipboardList className="h-5 w-5" />
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="ev-mono text-[11px] font-medium tracking-[0.14em] text-[#ED2338] uppercase">
                  Step 01
                </span>
              </div>
              <h3 className="ev-heading-font mt-0.5 text-xl font-semibold tracking-tight text-[#F0EDE5]">
                Registration Form
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#A3A3A3]">
                Submit your details to the crew.
              </p>

              <a
                href={RECRUITMENT_BRAND.registrationFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                autoFocus
                data-part="join-google-form-link"
                className="ev-btn-primary mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm sm:w-auto"
              >
                <span>Register</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Step 02: WhatsApp Group */}
        <div
          data-part="join-whatsapp-card"
          className="rounded-xl border border-white/[0.09] bg-[#0D0D0D] p-5 shadow-[inset_0_1px_0_rgba(240,237,229,0.04)]"
        >
          <div className="flex items-start gap-3.5">
            <span
              aria-hidden="true"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.04] text-[#F0EDE5]"
            >
              <MessageCircle className="h-5 w-5" />
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="ev-mono text-[11px] font-medium tracking-[0.14em] text-[#777777] uppercase">
                  Step 02
                </span>
              </div>
              <h3 className="ev-heading-font mt-0.5 text-xl font-semibold tracking-tight text-[#F0EDE5]">
                Recruitment WhatsApp Group
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#A3A3A3]">
                Join the official recruitment WhatsApp group for future updates.
              </p>

              <a
                href={RECRUITMENT_BRAND.whatsappGroupUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-part="join-whatsapp-link"
                className="ev-btn-glass mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm sm:w-auto"
              >
                <span>Join WhatsApp Group</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
