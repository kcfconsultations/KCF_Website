import React, { useId, useRef } from "react";
import { ExternalLink, Trash2, X } from "lucide-react";
import QrCodeCanvas from "../components/QrCodeCanvas.jsx";
import { useNativeDialog } from "../hooks/useNativeDialog.js";

export function StatusPill({ status }) {
  const styles = {
    registered: "border-zinc-700 bg-zinc-800/80 text-zinc-200",
    being_evaluated: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    evaluated: "border-sky-500/40 bg-sky-500/15 text-sky-300",
    nominated: "border-red-500/45 bg-red-600/20 text-[#fca5a5]",
    invited: "border-emerald-500/40 bg-emerald-600/20 text-emerald-300",
  };
  const labels = {
    registered: "Registered",
    being_evaluated: "Being Evaluated",
    evaluated: "Evaluated",
    nominated: "Nominated",
    invited: "Invited",
  };
  return (
    <span
      className={`ev-mono inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${styles[status] || styles.registered}`}
    >
      {labels[status] || status}
    </span>
  );
}

export default function StudentDossierModal({
  open,
  detail,
  formSchema = [],
  isOffice = false,
  onRequestDelete,
  onClose,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useNativeDialog(dialogRef, open);

  const reg = detail?.registration;
  const evaluations = detail?.evaluations || [];
  const labelMap = new Map(formSchema.map((f) => [f.key, f]));

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={onClose}
      className="kcf-event-dialog"
    >
      <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] bg-[#0b0b0f] px-6 py-4">
        <div>
          <p className="ev-mono text-[11px] text-[#f87171]">
            {reg?.shortCode || "STUDENT DOSSIER"}
          </p>
          <h2 id={titleId} className="ev-heading-font mt-1 text-xl font-medium text-[#fafafa]">
            {reg?.fullName || "Applicant Details"}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close student dossier"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#94a3b8] hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {reg ? (
        <div className="space-y-5 overflow-y-auto p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#09090d] p-4">
            <dl className="grid flex-1 grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-[#94a3b8]">Roll No.</dt>
                <dd className="ev-mono mt-0.5 text-[#fafafa]">{reg.rollNo}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#94a3b8]">Year of Study</dt>
                <dd className="mt-0.5 text-[#fafafa]">{reg.yearOfStudy}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#94a3b8]">Domain</dt>
                <dd className="mt-0.5 font-medium text-[#f87171]">{reg.domain}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#94a3b8]">Status</dt>
                <dd className="mt-1">
                  <StatusPill status={reg.status} />
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-[#94a3b8]">Email</dt>
                <dd className="mt-0.5 break-all text-[#cbd5e1]">{reg.email}</dd>
              </div>
            </dl>
            <QrCodeCanvas
              value={reg.qrToken}
              size={140}
              downloadFilename={`${reg.shortCode}.png`}
              showDownload={false}
            />
          </div>

          {/* Dynamic Extra Fields */}
          <div className="space-y-3">
            <h3 className="ev-mono text-xs tracking-[0.12em] text-[#94a3b8] uppercase">
              Application Responses
            </h3>
            {Object.entries(reg.extraFields || {}).map(([key, val]) => {
              const def = labelMap.get(key);
              const isLink =
                typeof val === "string" && val.startsWith("https://");
              return (
                <div
                  key={key}
                  className="rounded-xl border border-white/[0.07] bg-[#09090d] p-3.5"
                >
                  <p className="text-xs font-medium text-[#94a3b8]">
                    {def?.label || key}
                  </p>
                  {val ? (
                    isLink ? (
                      <a
                        href={val}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1.5 break-all text-sm text-[#f87171] underline hover:text-white"
                      >
                        <span>{val}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <p className="mt-1 whitespace-pre-wrap text-sm text-[#fafafa]">
                        {val}
                      </p>
                    )
                  ) : (
                    <p className="mt-1 text-xs text-[#71717a] italic">Not provided</p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Proctor Evaluations if any */}
          {evaluations.length > 0 ? (
            <div className="space-y-3">
              <h3 className="ev-mono text-xs tracking-[0.12em] text-[#94a3b8] uppercase">
                Proctor Evaluations ({evaluations.length})
              </h3>
              {evaluations.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-white/[0.08] bg-[#09090d] p-4 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#fafafa]">
                      Proctor: {ev.proctorName}
                    </span>
                    <span className="ev-mono rounded-full bg-red-600/20 px-2.5 py-0.5 text-xs font-semibold text-[#fca5a5]">
                      {ev.totalMarks} / {ev.maxTotalMarks}
                    </span>
                  </div>
                  <ul className="mt-2.5 space-y-1 text-xs text-[#cbd5e1]">
                    {ev.criteria.map((c, idx) => (
                      <li key={idx} className="flex justify-between gap-2">
                        <span>
                          {c.name}
                          {c.comment ? `: ${c.comment}` : ""}
                        </span>
                        <span className="ev-mono shrink-0 text-[#94a3b8]">
                          {c.marks}/{c.maxMarks}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {ev.overallComment ? (
                    <p className="mt-2.5 border-t border-white/[0.06] pt-2 text-xs text-[#94a3b8]">
                      Overall: {ev.overallComment}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          {isOffice && onRequestDelete ? (
            <div className="flex items-center justify-end border-t border-white/[0.08] pt-4">
              <button
                type="button"
                onClick={() => onRequestDelete(reg)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-500/35 bg-red-600/12 px-4 py-1.5 text-xs font-medium text-[#fca5a5] transition-colors hover:bg-red-600/25 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete registration</span>
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}
