import React from "react";
import { CheckCircle2, Lock, LogOut, Mail, ShieldCheck } from "lucide-react";
import QrCodeCanvas from "./QrCodeCanvas.jsx";

export default function RegistrationReceiptView({
  applicant,
  receipt,
  authBusy,
  onSignOut,
  onDone,
}) {
  return (
    <div data-part="application-receipt" className="space-y-5">
      {/* Compact Verified Student Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0D0D0D] px-4 py-2.5 text-xs">
        <div className="flex min-w-0 items-center gap-2 text-[#D4D4D4]">
          <ShieldCheck
            className="h-4 w-4 shrink-0 text-[#4ade80]"
            aria-hidden="true"
          />
          <span className="truncate font-medium text-[#F0EDE5]">
            {applicant?.email}
          </span>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          disabled={authBusy}
          className="inline-flex cursor-pointer items-center gap-1.5 text-[#A3A3A3] transition-colors hover:text-[#F0EDE5] disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>

      <div className="flex flex-col items-center rounded-2xl border border-[#4ade80]/30 bg-[#166534]/15 p-5 text-center">
        <div className="mb-3 flex items-center gap-2 text-[#4ade80]">
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="ev-mono text-xs tracking-[0.1em]">
            REGISTRATION CONFIRMED
          </span>
        </div>

        {receipt.qrToken ? (
          <QrCodeCanvas
            value={receipt.qrToken}
            size={184}
            downloadFilename={`${receipt.shortCode || "kcf-pass"}.png`}
          />
        ) : null}

        <p className="ev-mono mt-4 text-xs tracking-[0.12em] text-[#777777] uppercase">
          OPERATIVE CODE
        </p>
        <p className="ev-heading-font mt-0.5 text-3xl font-semibold tracking-tight text-[#F0EDE5]">
          {receipt.shortCode}
        </p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#F0EDE5]">
          <Mail className="h-3.5 w-3.5 text-[#ED2338]" aria-hidden="true" />
          <span>
            Confirmation &amp; QR pass sent to{" "}
            <strong className="text-[#F0EDE5]">{receipt.email}</strong>
          </span>
        </p>
      </div>

      <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-white/[0.08] bg-[#0D0D0D] p-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-[#777777]">Name</dt>
          <dd className="mt-0.5 font-medium text-[#F0EDE5]">
            {receipt.fullName}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[#777777]">Roll No.</dt>
          <dd className="ev-mono mt-0.5 text-[#F0EDE5]">{receipt.rollNo}</dd>
        </div>
        <div>
          <dt className="text-xs text-[#777777]">Domain</dt>
          <dd className="mt-0.5 font-medium text-[#ED2338]">{receipt.domain}</dd>
        </div>
      </dl>

      <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#0D0D0D] p-3.5 text-xs text-[#A3A3A3]">
        <p className="flex items-start gap-2">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#777777]" aria-hidden="true" />
          <span>
            Your registration is locked and cannot be edited directly. Present
            this QR pass at the venue check-in desk.
          </span>
        </p>
        <p className="border-t border-white/[0.06] pt-2 text-[#D4D4D4]">
          Facing any issue during registration or entered a wrong detail?
          Contact our POC — we can reset your registration so you can
          re-register cleanly.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
        <button
          type="button"
          onClick={onDone}
          className="ev-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2 text-sm"
        >
          <span>Done</span>
        </button>
      </div>
    </div>
  );
}
