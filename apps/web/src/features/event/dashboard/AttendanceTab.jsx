import React, { useState } from "react";
import {
  Camera,
  CheckCircle2,
  Download,
  Search,
  Trash2,
  UserPlus,
} from "lucide-react";
import {
  DEFAULT_EVENT_EXTRA_FIELDS,
  EVENT_DOMAINS,
  EVENT_YEARS_OF_STUDY,
} from "@kcf/contracts";
import {
  checkInRegistration,
  createWalkInRegistration,
  deleteEventRegistration,
  getEventCsvExportUrl,
  lookupRegistrationByCode,
} from "../services/recruitment-client.js";
import QrCodeCanvas from "../components/QrCodeCanvas.jsx";
import { createRequestId } from "../lib/request-id.js";
import DeleteRegistrationDialog from "./DeleteRegistrationDialog.jsx";
import QrScannerModal from "./QrScannerModal.jsx";
import { StatusPill } from "./StudentDossierModal.jsx";

export default function AttendanceTab({
  formSchema = DEFAULT_EVENT_EXTRA_FIELDS,
  isOffice = false,
}) {
  const [scannerOpen, setScannerOpen] = useState(false);
  const [lookupInput, setLookupInput] = useState("");
  const [found, setFound] = useState(null);
  const [lookupError, setLookupError] = useState("");
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkInMessage, setCheckInMessage] = useState("");

  // Live Walk-In Registration state
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInSubmitting, setWalkInSubmitting] = useState(false);
  const [walkInError, setWalkInError] = useState("");
  const [walkInReceipt, setWalkInReceipt] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function handleConfirmDelete(reg) {
    await deleteEventRegistration(reg.id);
    if (found?.id === reg.id) setFound(null);
    if (walkInReceipt?.id === reg.id) setWalkInReceipt(null);
    setCheckInMessage(
      `Deleted registration for ${reg.fullName} (${reg.rollNo}).`,
    );
  }

  async function runLookup(code) {
    const cleaned = code.trim();
    if (!cleaned) return;
    setLookupError("");
    setCheckInMessage("");
    try {
      const res = await lookupRegistrationByCode(cleaned);
      setFound(res.registration);
    } catch (err) {
      setFound(null);
      setLookupError(err?.message || "Student not found");
    }
  }

  async function handleMarkPresent() {
    if (!found) return;
    setCheckingIn(true);
    setLookupError("");
    try {
      const updated = await checkInRegistration(found.id);
      setFound(updated);
      setCheckInMessage(
        `${updated.fullName} marked present and moved to "Being Evaluated" queue.`,
      );
    } catch (err) {
      setLookupError(err?.message || "Failed to mark present");
    } finally {
      setCheckingIn(false);
    }
  }

  async function handleWalkInSubmit(e) {
    e.preventDefault();
    setWalkInError("");
    const fd = new FormData(e.currentTarget);
    const extraFields = {};
    for (const f of formSchema) {
      extraFields[f.key] = String(fd.get(`walkin_${f.key}`) || "").trim();
    }

    setWalkInSubmitting(true);
    try {
      const created = await createWalkInRegistration({
        fullName: String(fd.get("fullName") || ""),
        rollNo: String(fd.get("rollNo") || ""),
        email: String(fd.get("email") || ""),
        yearOfStudy: String(fd.get("yearOfStudy") || ""),
        domain: String(fd.get("domain") || ""),
        extraFields,
        markPresent: fd.get("markPresent") === "on",
        requestId: createRequestId(),
      });
      setWalkInReceipt(created);
      setFound(created);
      e.currentTarget.reset();
    } catch (err) {
      setWalkInError(err?.message || "Walk-in registration failed");
    } finally {
      setWalkInSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#111115] p-5">
        <div>
          <h2 className="ev-heading-font text-xl font-medium text-[#fafafa]">
            On-the-Day Attendance Desk
          </h2>
          <p className="mt-1 text-sm text-[#94a3b8]">
            Scan a student QR pass or enter their code/roll number to move them
            into the Proctor Terminal queue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="ev-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Scan Student QR</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setWalkInOpen((v) => !v);
              setWalkInReceipt(null);
            }}
            className="ev-btn-glass inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm"
          >
            <UserPlus className="h-4 w-4 text-[#f87171]" aria-hidden="true" />
            <span>{walkInOpen ? "Close Walk-In Form" : "Live Walk-In Register"}</span>
          </button>

          <a
            href={getEventCsvExportUrl("attendance")}
            download
            className="ev-btn-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export Attendance CSV</span>
          </a>
        </div>
      </div>

      {/* Instant Code / Roll Lookup */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runLookup(lookupInput);
        }}
        className="flex gap-2.5"
      >
        <input
          type="text"
          value={lookupInput}
          onChange={(e) => setLookupInput(e.target.value)}
          placeholder="Paste QR token (kcf:ev:...), Operative Code (KCF-26-XXXX), or Roll No..."
          className="ev-field-input flex-1"
        />
        <button
          type="submit"
          className="ev-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          <span>Lookup</span>
        </button>
      </form>

      {lookupError ? (
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-600/15 p-4 text-sm text-[#fca5a5]">
          {lookupError}
        </div>
      ) : null}

      {checkInMessage ? (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-600/15 p-4 text-sm text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{checkInMessage}</span>
        </div>
      ) : null}

      {/* Found Student Quick Check-In Card */}
      {found ? (
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-red-500/35 bg-[#111115] p-6 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="ev-heading-font text-2xl font-semibold text-[#fafafa]">
                {found.fullName}
              </h3>
              <StatusPill status={found.status} />
            </div>
            <p className="ev-mono text-sm text-[#cbd5e1]">
              {found.rollNo} · {found.shortCode} · {found.yearOfStudy}
            </p>
            <p className="text-sm font-medium text-[#f87171]">
              Domain: {found.domain}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {found.status === "registered" ? (
              <button
                type="button"
                disabled={checkingIn}
                onClick={() => void handleMarkPresent()}
                className="ev-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-sm"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>
                  {checkingIn ? "Marking present..." : "Mark Present → Being Evaluated"}
                </span>
              </button>
            ) : (
              <span className="rounded-full border border-emerald-500/35 bg-emerald-600/15 px-4 py-2 text-xs font-medium text-emerald-300">
                Already checked in
              </span>
            )}
            {isOffice ? (
              <button
                type="button"
                onClick={() => setDeleteTarget(found)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-500/35 bg-red-600/12 px-4 py-2 text-xs font-medium text-[#fca5a5] transition-colors hover:bg-red-600/25 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Live Walk-In Registration Panel */}
      {walkInOpen ? (
        <div className="rounded-2xl border border-white/[0.1] bg-[#111115] p-6">
          <h3 className="ev-heading-font text-lg font-medium text-[#fafafa]">
            Live Walk-In Registration
          </h3>
          <p className="mt-1 text-sm text-[#94a3b8]">
            Register an on-spot student directly into the database and optionally
            send them straight to the Proctor queue.
          </p>

          {walkInError ? (
            <div role="alert" className="mt-4 rounded-xl border border-red-500/40 bg-red-600/15 p-3.5 text-sm text-[#fca5a5]">
              {walkInError}
            </div>
          ) : null}

          {walkInReceipt ? (
            <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-600/10 p-5 text-center sm:flex-row sm:text-left">
              <QrCodeCanvas
                value={walkInReceipt.qrToken}
                size={150}
                downloadFilename={`${walkInReceipt.shortCode}.png`}
              />
              <div>
                <p className="text-sm font-medium text-emerald-300">
                  Walk-in registered &amp; QR pass emailed!
                </p>
                <p className="ev-heading-font mt-1 text-2xl font-semibold text-[#fafafa]">
                  {walkInReceipt.fullName} ({walkInReceipt.shortCode})
                </p>
                <p className="mt-1 text-sm text-[#cbd5e1]">
                  {walkInReceipt.rollNo} · {walkInReceipt.domain} · Status:{" "}
                  <strong>{walkInReceipt.status}</strong>
                </p>
              </div>
            </div>
          ) : null}

          <form onSubmit={handleWalkInSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="walkin-full-name" className="mb-1 block text-xs font-medium text-[#cbd5e1]">
                  Full Name *
                </label>
                <input id="walkin-full-name" name="fullName" required minLength={2} className="ev-field-input" />
              </div>
              <div>
                <label htmlFor="walkin-roll-no" className="mb-1 block text-xs font-medium text-[#cbd5e1]">
                  Roll Number *
                </label>
                <input id="walkin-roll-no" name="rollNo" required minLength={5} className="ev-field-input" />
              </div>
              <div>
                <label htmlFor="walkin-email" className="mb-1 block text-xs font-medium text-[#cbd5e1]">
                  Email *
                </label>
                <input id="walkin-email" name="email" type="email" required className="ev-field-input" />
              </div>
              <div>
                <label htmlFor="walkin-year" className="mb-1 block text-xs font-medium text-[#cbd5e1]">
                  Year of Study *
                </label>
                <select id="walkin-year" name="yearOfStudy" required className="ev-field-input">
                  {EVENT_YEARS_OF_STUDY.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="walkin-domain" className="mb-1 block text-xs font-medium text-[#cbd5e1]">
                  Domain *
                </label>
                <select id="walkin-domain" name="domain" required className="ev-field-input">
                  {EVENT_DOMAINS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              {formSchema.map((f) => (
                <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2 lg:col-span-3" : ""}>
                  <label htmlFor={`walkin-${f.key}`} className="mb-1 block text-xs font-medium text-[#cbd5e1]">
                    {f.label} {f.required ? "*" : "(optional)"}
                  </label>
                  {f.type === "textarea" ? (
                    <textarea
                      id={`walkin-${f.key}`}
                      name={`walkin_${f.key}`}
                      required={f.required}
                      maxLength={f.maxLength}
                      rows={2}
                      placeholder={f.placeholder}
                      className="ev-field-input resize-y"
                    />
                  ) : f.type === "select" && f.options?.length ? (
                    <select
                      id={`walkin-${f.key}`}
                      name={`walkin_${f.key}`}
                      required={f.required}
                      defaultValue=""
                      className="ev-field-input"
                    >
                      <option value="">Select an option</option>
                      {f.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`walkin-${f.key}`}
                      name={`walkin_${f.key}`}
                      type={f.type === "drive_url" ? "url" : "text"}
                      required={f.required}
                      maxLength={f.maxLength}
                      placeholder={f.placeholder}
                      className="ev-field-input"
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#cbd5e1]">
                <input
                  type="checkbox"
                  name="markPresent"
                  defaultChecked
                  className="h-4 w-4 accent-[#dc2626]"
                />
                <span>Immediately mark Present (move to Being Evaluated)</span>
              </label>

              <button
                type="submit"
                disabled={walkInSubmitting}
                className="ev-btn-primary cursor-pointer rounded-full px-6 py-2.5 text-sm disabled:opacity-60"
              >
                {walkInSubmitting ? "Registering..." : "Register Walk-In"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => {
          setScannerOpen(false);
          setLookupInput(code);
          void runLookup(code);
        }}
      />

      {isOffice ? (
        <DeleteRegistrationDialog
          registration={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </div>
  );
}
