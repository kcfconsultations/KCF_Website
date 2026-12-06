import React, { useEffect, useRef, useState } from "react";
import { Camera, Download, Trash2, UserPlus } from "lucide-react";
import {
  containsDisallowedMarkup,
  DEFAULT_EVENT_EXTRA_FIELDS,
  EVENT_DOMAINS,
  EVENT_FIELD_LIMITS,
  EVENT_YEARS_OF_STUDY,
  isKiitEmail,
  isValidRollNo,
  KIIT_EMAIL_DOMAIN,
  validateDriveUrl,
} from "@kcf/contracts";
import {
  checkInRegistration,
  createWalkInRegistration,
  deleteEventRegistration,
  fetchRegistrations,
  getEventWorkbookExportUrl,
  lookupRegistrationByCode,
} from "../services/recruitment-client.js";
import QrCodeCanvas from "../components/QrCodeCanvas.jsx";
import { createRequestId } from "../lib/request-id.js";
import DeleteRegistrationDialog from "./DeleteRegistrationDialog.jsx";
import QrScannerModal from "./QrScannerModal.jsx";
import { StatusPill } from "./StudentDossierModal.jsx";
import {
  DashboardRefreshButton,
  DashboardSearchInput,
  DeleteIconButton,
  MarkPresentButton,
} from "./DashboardControls.jsx";
import { showEventToast } from "./event-toast.js";

export default function AttendanceTab({
  formSchema = DEFAULT_EVENT_EXTRA_FIELDS,
  isOffice = false,
}) {
  const [scannerOpen, setScannerOpen] = useState(false);
  const [found, setFound] = useState(null);
  const [checkingIn, setCheckingIn] = useState(false);

  // Live Walk-In Registration state
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInSubmitting, setWalkInSubmitting] = useState(false);
  const [walkInReceipt, setWalkInReceipt] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Live Pending Check-In List (status === "registered" only, with active search)
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [pendingItems, setPendingItems] = useState([]);
  const [pendingLoading, setPendingLoading] = useState(true);
  const [rowBusyId, setRowBusyId] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);
  const reqSeqRef = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery), 250);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    const seq = ++reqSeqRef.current;
    let active = true;
    fetchRegistrations({ status: "registered", q: debouncedQuery })
      .then((res) => {
        if (!active || seq !== reqSeqRef.current) return;
        const rows = Array.isArray(res?.items)
          ? res.items.filter((item) => item.status === "registered")
          : [];
        setPendingItems(rows);
        setPendingLoading(false);
      })
      .catch((err) => {
        if (!active || seq !== reqSeqRef.current) return;
        showEventToast({
          type: "error",
          title: "Load failed",
          message: err?.message || "Could not load pending check-ins",
        });
        setPendingLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedQuery, refreshTick]);

  // Background poll every 15s so desk stays live as students register or check in
  useEffect(() => {
    const interval = setInterval(() => {
      setRefreshTick((t) => t + 1);
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  function refreshPending() {
    setPendingLoading(true);
    setRefreshTick((t) => t + 1);
  }

  async function handleConfirmDelete(reg) {
    await deleteEventRegistration(reg.id);
    if (found?.id === reg.id) setFound(null);
    if (walkInReceipt?.id === reg.id) setWalkInReceipt(null);
    setPendingItems((prev) => prev.filter((item) => item.id !== reg.id));
    showEventToast({
      type: "success",
      title: "Registration deleted",
      message: `${reg.fullName} (${reg.rollNo})`,
    });
  }

  async function runLookup(code) {
    const cleaned = code.trim();
    if (!cleaned) return;
    try {
      const res = await lookupRegistrationByCode(cleaned);
      setFound(res.registration);
    } catch (err) {
      setFound(null);
      showEventToast({
        type: "error",
        title: "Lookup failed",
        message: err?.message || "Student not found",
      });
    }
  }

  async function handleMarkPresent() {
    if (!found) return;
    setCheckingIn(true);
    try {
      const updated = await checkInRegistration(found.id);
      setFound(updated);
      setPendingItems((prev) => prev.filter((item) => item.id !== updated.id));
      showEventToast({
        type: "success",
        title: "Checked in",
        message: `${updated.fullName} moved to proctor queue.`,
      });
    } catch (err) {
      showEventToast({
        type: "error",
        title: "Check-in failed",
        message: err?.message || "Failed to mark present",
      });
    } finally {
      setCheckingIn(false);
    }
  }

  async function handleRowMarkPresent(reg) {
    setRowBusyId(reg.id);
    try {
      const updated = await checkInRegistration(reg.id);
      setPendingItems((prev) => prev.filter((item) => item.id !== updated.id));
      if (found?.id === updated.id) setFound(updated);
      showEventToast({
        type: "success",
        title: "Checked in",
        message: `${updated.fullName} moved to proctor queue.`,
      });
    } catch (err) {
      showEventToast({
        type: "error",
        title: "Check-in failed",
        message: err?.message || "Failed to mark present",
      });
    } finally {
      setRowBusyId("");
    }
  }

  async function handleWalkInSubmit(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const fullName = String(fd.get("fullName") || "").trim();
    const rollNo = String(fd.get("rollNo") || "").trim();
    const email = String(fd.get("email") || "").trim();

    if (
      fullName.length < EVENT_FIELD_LIMITS.fullNameMin ||
      fullName.length > EVENT_FIELD_LIMITS.fullNameMax ||
      containsDisallowedMarkup(fullName)
    ) {
      showEventToast({
        type: "error",
        title: "Invalid name",
        message: `Enter a plain-text full name (${EVENT_FIELD_LIMITS.fullNameMin}–${EVENT_FIELD_LIMITS.fullNameMax} characters).`,
      });
      return;
    }
    if (!isValidRollNo(rollNo)) {
      showEventToast({
        type: "error",
        title: "Invalid roll number",
        message: `Roll number must be ${EVENT_FIELD_LIMITS.rollNoMin} to ${EVENT_FIELD_LIMITS.rollNoMax} digits.`,
      });
      return;
    }
    if (email.length > EVENT_FIELD_LIMITS.emailMax || !isKiitEmail(email)) {
      showEventToast({
        type: "error",
        title: "Invalid email",
        message: `Only @${KIIT_EMAIL_DOMAIN} email addresses (up to ${EVENT_FIELD_LIMITS.emailMax} characters) are allowed.`,
      });
      return;
    }

    const extraFields = {};
    for (const f of formSchema) {
      const val = String(fd.get(`walkin_${f.key}`) || "").trim();
      if (f.required && !val) {
        showEventToast({
          type: "error",
          title: "Missing field",
          message: `${f.label} is required.`,
        });
        return;
      }
      if (val && val.length > f.maxLength) {
        showEventToast({
          type: "error",
          title: "Text too long",
          message: `${f.label} must be at most ${f.maxLength} characters.`,
        });
        return;
      }
      if (val && containsDisallowedMarkup(val)) {
        showEventToast({
          type: "error",
          title: "Invalid input",
          message: `${f.label} must be plain text without HTML or unsafe links.`,
        });
        return;
      }
      if (f.type === "drive_url" && val && validateDriveUrl(val) === null) {
        showEventToast({
          type: "error",
          title: "Invalid Drive link",
          message: `${f.label} must be a valid https://drive.google.com or https://docs.google.com link.`,
        });
        return;
      }
      extraFields[f.key] = val;
    }

    setWalkInSubmitting(true);
    try {
      const created = await createWalkInRegistration({
        fullName,
        rollNo,
        email,
        yearOfStudy: String(fd.get("yearOfStudy") || ""),
        domain: String(fd.get("domain") || ""),
        extraFields,
        markPresent: fd.get("markPresent") === "on",
        requestId: createRequestId(),
      });
      setWalkInReceipt(created);
      setFound(created);
      setRefreshTick((t) => t + 1);
      showEventToast({
        type: "success",
        title: "Walk-in registered",
        message: `${created.fullName} (${created.rollNo})`,
      });
      e.currentTarget.reset();
    } catch (err) {
      showEventToast({
        type: "error",
        title: "Walk-in failed",
        message: err?.message || "Walk-in registration failed",
      });
    } finally {
      setWalkInSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-5 lg:flex-row lg:items-center lg:justify-between">
        <h2 className="ev-heading-font text-lg font-semibold tracking-tight text-[var(--ev-dash-ink)]">
          Attendance
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="ev-btn-primary inline-flex h-[38px] cursor-pointer items-center gap-2 rounded-xl px-4 text-xs"
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scan QR</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setWalkInOpen((v) => !v);
              setWalkInReceipt(null);
            }}
            className="ev-btn-glass inline-flex h-[38px] cursor-pointer items-center gap-2 rounded-xl px-4 text-xs"
          >
            <UserPlus className="h-3.5 w-3.5 text-[#f87171]" aria-hidden="true" />
            <span>{walkInOpen ? "Close Walk-In" : "Walk-In"}</span>
          </button>

          <a
            href={getEventWorkbookExportUrl("attendance")}
            download
            className="ev-btn-glass inline-flex h-[38px] items-center gap-1.5 rounded-xl px-4 text-xs"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export</span>
          </a>
        </div>
      </div>

      {/* Found Student Quick Check-In Card */}
      {found ? (
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-red-500/35 bg-[var(--ev-dash-surface)] p-6 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="ev-heading-font text-2xl font-semibold text-[var(--ev-dash-ink)]">
                {found.fullName}
              </h3>
              <StatusPill status={found.status} />
            </div>
            <p className="ev-mono flex flex-wrap gap-x-3 text-xs text-[#cbd5e1]">
              <span>{found.rollNo}</span>
              <span>{found.shortCode}</span>
              <span>{found.yearOfStudy}</span>
            </p>
            <p className="text-sm font-medium text-[#f87171]">
              {found.domain}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {found.status === "registered" ? (
              <MarkPresentButton
                size="lg"
                busy={checkingIn}
                label="Mark Present"
                busyLabel="Saving"
                onClick={() => void handleMarkPresent()}
              />
            ) : (
              <span className="rounded-md border border-emerald-500/35 bg-emerald-600/15 px-4 py-2 text-xs font-medium text-emerald-300">
                Checked in
              </span>
            )}
            {isOffice ? (
              <button
                type="button"
                onClick={() => setDeleteTarget(found)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-red-500/35 bg-red-600/12 px-4 py-2 text-xs font-medium text-[#fca5a5] transition-colors hover:bg-red-600/25 hover:text-white"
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
        <div className="rounded-2xl border border-white/[0.1] bg-[var(--ev-dash-surface)] p-6">
          <h3 className="ev-heading-font text-base font-medium text-[var(--ev-dash-ink)]">
            Walk-In Registration
          </h3>

          {walkInReceipt ? (
            <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-600/10 p-5 text-center sm:flex-row sm:text-left">
              <QrCodeCanvas
                value={walkInReceipt.qrToken}
                size={150}
                downloadFilename={`${walkInReceipt.shortCode}.png`}
              />
              <div>
                <p className="text-xs font-medium text-emerald-300">
                  Registered and QR emailed
                </p>
                <p className="ev-heading-font mt-1 text-2xl font-semibold text-[var(--ev-dash-ink)]">
                  {walkInReceipt.fullName} ({walkInReceipt.shortCode})
                </p>
                <p className="mt-1 text-xs text-[#cbd5e1]">
                  {walkInReceipt.rollNo} / {walkInReceipt.domain} /{" "}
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
                <input
                  id="walkin-full-name"
                  name="fullName"
                  type="text"
                  required
                  minLength={EVENT_FIELD_LIMITS.fullNameMin}
                  maxLength={EVENT_FIELD_LIMITS.fullNameMax}
                  className="ev-field-input"
                />
              </div>
              <div>
                <label htmlFor="walkin-roll-no" className="mb-1 block text-xs font-medium text-[#cbd5e1]">
                  Roll Number *
                </label>
                <input
                  id="walkin-roll-no"
                  name="rollNo"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{5,11}"
                  required
                  minLength={EVENT_FIELD_LIMITS.rollNoMin}
                  maxLength={EVENT_FIELD_LIMITS.rollNoMax}
                  placeholder="e.g. 24051808"
                  className="ev-field-input"
                />
              </div>
              <div>
                <label htmlFor="walkin-email" className="mb-1 block text-xs font-medium text-[#cbd5e1]">
                  KIIT Email *
                </label>
                <input
                  id="walkin-email"
                  name="email"
                  type="email"
                  required
                  maxLength={EVENT_FIELD_LIMITS.emailMax}
                  placeholder="rollno@kiit.ac.in"
                  className="ev-field-input"
                />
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
                className="ev-btn-primary cursor-pointer rounded-md px-6 py-2.5 text-sm disabled:opacity-60"
              >
                {walkInSubmitting ? "Registering..." : "Register Walk-In"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Live Pending Check-In List (status === "registered") */}
      <div
        data-part="attendance-pending-list"
        className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#111115] p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="ev-heading-font text-lg font-medium text-[#fafafa]">
            Pending Check-In:{" "}
            <span className="tabular-nums text-[#F0EDE5]">
              {pendingItems.length}
            </span>
          </h3>

          <div className="flex flex-1 items-center justify-end gap-2 sm:max-w-md">
            <DashboardSearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              ariaLabel="Search pending check-in students"
              className="flex-1"
            />
            <DashboardRefreshButton onClick={refreshPending} />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-white/[0.06] bg-[var(--ev-dash-well)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.08] bg-[#141418] text-xs text-[var(--ev-dash-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Roll No.</th>
                <th className="px-4 py-3 font-medium">Domain</th>
                <th className="px-4 py-3 font-medium">Year</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {pendingLoading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-[var(--ev-dash-muted)]"
                  >
                    Loading
                  </td>
                </tr>
              ) : pendingItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-[var(--ev-dash-muted)]"
                  >
                    {debouncedQuery
                      ? "No matching students."
                      : "No pending check-ins."}
                  </td>
                </tr>
              ) : (
                pendingItems.map((reg) => (
                  <tr
                    key={reg.id}
                    className="transition-colors hover:bg-white/[0.025]"
                  >
                    <td className="px-4 py-3">
                      <span className="block font-medium text-[#fafafa]">
                        {reg.fullName}
                      </span>
                      <span className="ev-mono block text-xs text-[#71717a]">
                        {reg.shortCode}
                      </span>
                    </td>
                    <td className="ev-mono px-4 py-3 text-xs text-[#e2e8f0]">
                      {reg.rollNo}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#f0ede5]">
                      {reg.domain}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#94a3b8]">
                      {reg.yearOfStudy}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status={reg.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <MarkPresentButton
                          busy={rowBusyId === reg.id}
                          onClick={() => void handleRowMarkPresent(reg)}
                        />
                        {isOffice ? (
                          <DeleteIconButton
                            label={`Delete ${reg.fullName}`}
                            onClick={() => setDeleteTarget(reg)}
                          />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => {
          setScannerOpen(false);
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
