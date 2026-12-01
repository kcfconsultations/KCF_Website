import React, { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, ArrowRight, CheckCircle2, Mail, X } from "lucide-react";
import {
  DEFAULT_EVENT_EXTRA_FIELDS,
  DOMAIN_ID_TO_NAME,
  EVENT_YEARS_OF_STUDY,
} from "@kcf/contracts";
import Turnstile from "../../../shared/components/Turnstile.jsx";
import { CREW_ROLES } from "../data/recruitment.data.js";
import {
  clearSavedReceipt,
  fetchEventConfig,
  getSavedReceipt,
  submitRecruitmentApplication,
} from "../services/recruitment-client.js";
import QrCodeCanvas from "./QrCodeCanvas.jsx";

function createRequestId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "00000000-0000-4000-8000-000000000000";
}

function linkErrorToDescribedBy(input, showError) {
  const errorId = input.dataset.error;
  if (!errorId) return;
  const ids = (input.getAttribute("aria-describedby") || "")
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (showError) ids.push(errorId);
  if (ids.length) input.setAttribute("aria-describedby", ids.join(" "));
  else input.removeAttribute("aria-describedby");
}

/**
 * Schema-driven native <dialog> Recruitment Application Form.
 * - Renders core required fields + dynamic text/Drive fields from campaign `formSchema`.
 * - Enforces rigorous client + server validation, Turnstile, honeypot, and idempotent requestId.
 * - Displays an immediate scannable QR Pass with PNG download (no student login required).
 */
export default function ApplicationDialog({
  open,
  roleId: selectedRoleId,
  onRoleChange,
  onClose,
}) {
  const dialogRef = useRef(null);
  const formRef = useRef(null);
  const announcerTimerRef = useRef(null);
  const announcedFieldsRef = useRef(new WeakSet());
  const requestIdRef = useRef(createRequestId());

  const idPrefix = useId();
  const titleId = `${idPrefix}-title`;

  const roleValue = selectedRoleId || CREW_ROLES[0].id;
  const [formSchema, setFormSchema] = useState(DEFAULT_EVENT_EXTRA_FIELDS);
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [receipt, setReceipt] = useState(() => getSavedReceipt());
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    fetchEventConfig()
      .then((cfg) => {
        if (!active) return;
        if (Array.isArray(cfg?.formSchema) && cfg.formSchema.length > 0) {
          setFormSchema(cfg.formSchema);
        }
        if (typeof cfg?.registrationOpen === "boolean") {
          setRegistrationOpen(cfg.registrationOpen);
        }
      })
      .catch(() => {
        // Fallback to DEFAULT_EVENT_EXTRA_FIELDS if API is offline
      });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Safari light-dismiss fallback for <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof HTMLDialogElement === "undefined") return undefined;
    if ("closedBy" in HTMLDialogElement.prototype) return undefined;

    let pressedOutside = false;
    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };
    const onDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e) => {
      if (pressedOutside && isOutside(e)) dialog.close();
      pressedOutside = false;
    };
    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  // Sync aria-invalid and dynamic aria-describedby with :user-invalid
  useEffect(() => {
    const form = formRef.current;
    if (!form || receipt) return undefined;

    const syncControl = (control, shouldAnnounce = false) => {
      if (!control?.matches?.("input, select, textarea")) return;
      const isInvalid = control.matches?.(":user-invalid") ?? false;
      if (isInvalid) {
        if (shouldAnnounce && !announcedFieldsRef.current.has(control)) {
          const errorEl = control.dataset.error
            ? document.getElementById(control.dataset.error)
            : null;
          if (errorEl) {
            clearTimeout(announcerTimerRef.current);
            announcerTimerRef.current = setTimeout(() => {
              setLiveAnnouncement(errorEl.textContent?.trim() || "");
            }, 400);
          }
          announcedFieldsRef.current.add(control);
        }
        control.setAttribute("aria-invalid", "true");
        linkErrorToDescribedBy(control, true);
      } else {
        control.setAttribute("aria-invalid", "false");
        linkErrorToDescribedBy(control, false);
        announcedFieldsRef.current.delete(control);
      }
    };

    const onBlur = (e) => syncControl(e.target, true);
    const onInput = (e) => syncControl(e.target, false);
    const onChange = (e) => syncControl(e.target, true);
    const onInvalid = (e) => {
      announcedFieldsRef.current.add(e.target);
      syncControl(e.target, false);
    };

    form.addEventListener("blur", onBlur, true);
    form.addEventListener("input", onInput);
    form.addEventListener("change", onChange, true);
    form.addEventListener("invalid", onInvalid, true);
    return () => {
      clearTimeout(announcerTimerRef.current);
      form.removeEventListener("blur", onBlur, true);
      form.removeEventListener("input", onInput);
      form.removeEventListener("change", onChange, true);
      form.removeEventListener("invalid", onInvalid, true);
    };
  }, [receipt, open]);

  function handleDialogClose() {
    const dialog = dialogRef.current;
    if (dialog) dialog.returnValue = "";
    onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError("");
    const form = formRef.current;
    if (!form || !form.reportValidity()) return;

    const fd = new FormData(form);
    const extraFields = {};
    for (const field of formSchema) {
      extraFields[field.key] = String(fd.get(`extra_${field.key}`) || "").trim();
    }

    const domainName =
      DOMAIN_ID_TO_NAME[roleValue] ||
      CREW_ROLES.find((r) => r.id === roleValue)?.name ||
      "Marketing";

    setSubmitting(true);
    try {
      const saved = await submitRecruitmentApplication({
        fullName: String(fd.get("fullName") || ""),
        rollNo: String(fd.get("rollNo") || ""),
        email: String(fd.get("email") || ""),
        yearOfStudy: String(fd.get("yearOfStudy") || ""),
        domain: domainName,
        extraFields,
        website: String(fd.get("website") || ""),
        turnstileToken,
        requestId: requestIdRef.current,
      });
      setReceipt(saved);
      requestIdRef.current = createRequestId();
      setLiveAnnouncement(
        `Registration confirmed. Operative code ${saved.shortCode} assigned for ${saved.domain}.`,
      );
    } catch (err) {
      setSubmitError(err?.message || "Could not complete registration. Please check your details and try again.");
      setTurnstileReset((k) => k + 1);
      setTurnstileToken("");
    } finally {
      setSubmitting(false);
    }
  }

  function handleStartFresh() {
    clearSavedReceipt();
    setReceipt(null);
    setSubmitError("");
    requestIdRef.current = createRequestId();
    setTurnstileReset((k) => k + 1);
    setLiveAnnouncement("");
  }

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      data-component="event-application-dialog"
      className="kcf-event-dialog"
    >
      {/* Top Dossier Header */}
      <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0D0D0D] px-6 py-5">
        <h2
          id={titleId}
          className="ev-heading-font text-2xl font-medium tracking-tight text-[#F0EDE5]"
        >
          {receipt ? "Your recruitment pass." : "Join the KCF crew."}
        </h2>

        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close application dossier"
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.04] text-[#777777] transition-colors hover:border-[#ED2338]/40 hover:text-[#F0EDE5]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="overflow-y-auto px-6 py-6">
        <div aria-live="polite" className="ev-sr-only">
          {liveAnnouncement}
        </div>

        {receipt ? (
          <div data-part="application-receipt" className="space-y-5">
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
                  Confirmation &amp; QR pass queued for{" "}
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
                <dd className="ev-mono mt-0.5 text-[#F0EDE5]">
                  {receipt.rollNo}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#777777]">Domain</dt>
                <dd className="mt-0.5 font-medium text-[#ED2338]">
                  {receipt.domain}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={handleStartFresh}
                className="ev-btn-glass cursor-pointer rounded-full px-4 py-2 text-sm"
              >
                Register another student
              </button>

              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="ev-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2 text-sm"
              >
                <span>Done</span>
              </button>
            </div>
          </div>
        ) : !registrationOpen ? (
          <div className="rounded-2xl border border-white/10 bg-[#0D0D0D] p-6 text-center">
            <p className="text-base font-medium text-[#F0EDE5]">
              Online registration is currently closed.
            </p>
            <p className="mt-2 text-sm text-[#777777]">
              Visit the KCF desk at the venue for on-the-spot registration.
            </p>
          </div>
        ) : (
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="space-y-5"
            data-part="application-form"
          >
            {/* Hidden honeypot */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
            />

            {submitError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[#ED2338]/40 bg-[#ED2338]/15 p-3.5 text-sm text-[#F0EDE5]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            ) : null}

            {/* Core Required Fields */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${idPrefix}-name`}
                  className="block text-sm font-medium text-[#F0EDE5]"
                >
                  Full Name <span className="text-[#ED2338]">*</span>
                </label>
                <p id={`${idPrefix}-name-hint`} className="mt-0.5 mb-1.5 text-xs text-[#777777]">
                  Your full name as on KIIT ID.
                </p>
                <input
                  id={`${idPrefix}-name`}
                  name="fullName"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  autoComplete="name"
                  autoFocus
                  aria-invalid="false"
                  aria-describedby={`${idPrefix}-name-hint`}
                  data-error={`${idPrefix}-name-error`}
                  className="ev-field-input"
                />
                <p id={`${idPrefix}-name-error`} className="ev-error-msg">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Error: Enter your full name (2–120 characters).</span>
                </p>
              </div>

              <div>
                <label
                  htmlFor={`${idPrefix}-roll`}
                  className="block text-sm font-medium text-[#F0EDE5]"
                >
                  Roll Number <span className="text-[#ED2338]">*</span>
                </label>
                <p id={`${idPrefix}-roll-hint`} className="mt-0.5 mb-1.5 text-xs text-[#777777]">
                  Letters/digits only, e.g. 23051234.
                </p>
                <input
                  id={`${idPrefix}-roll`}
                  name="rollNo"
                  type="text"
                  required
                  minLength={5}
                  maxLength={20}
                  pattern="[A-Za-z0-9/\-]{5,20}"
                  aria-invalid="false"
                  aria-describedby={`${idPrefix}-roll-hint`}
                  data-error={`${idPrefix}-roll-error`}
                  className="ev-field-input"
                />
                <p id={`${idPrefix}-roll-error`} className="ev-error-msg">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Error: Enter a valid 5–20 character roll number.</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${idPrefix}-email`}
                  className="block text-sm font-medium text-[#F0EDE5]"
                >
                  Email Address <span className="text-[#ED2338]">*</span>
                </label>
                <p id={`${idPrefix}-email-hint`} className="mt-0.5 mb-1.5 text-xs text-[#777777]">
                  Your QR pass will be emailed here.
                </p>
                <input
                  id={`${idPrefix}-email`}
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  aria-invalid="false"
                  aria-describedby={`${idPrefix}-email-hint`}
                  data-error={`${idPrefix}-email-error`}
                  className="ev-field-input"
                />
                <p id={`${idPrefix}-email-error`} className="ev-error-msg">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Error: Enter a valid email address.</span>
                </p>
              </div>

              <div>
                <label
                  htmlFor={`${idPrefix}-year`}
                  className="block text-sm font-medium text-[#F0EDE5]"
                >
                  Year of Study <span className="text-[#ED2338]">*</span>
                </label>
                <p className="mt-0.5 mb-1.5 text-xs text-[#777777]">
                  Select your current academic year.
                </p>
                <select
                  id={`${idPrefix}-year`}
                  name="yearOfStudy"
                  required
                  defaultValue={EVENT_YEARS_OF_STUDY[0]}
                  aria-invalid="false"
                  className="ev-field-input"
                >
                  {EVENT_YEARS_OF_STUDY.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Domain Selector */}
            <div>
              <label
                htmlFor={`${idPrefix}-domain`}
                className="block text-sm font-medium text-[#F0EDE5]"
              >
                Domain <span className="text-[#ED2338]">*</span>
              </label>
              <p className="mt-0.5 mb-1.5 text-xs text-[#777777]">
                One domain per applicant.
              </p>
              <select
                id={`${idPrefix}-domain`}
                name="domain"
                required
                value={roleValue}
                onChange={(e) => onRoleChange?.(e.target.value)}
                aria-invalid="false"
                className="ev-field-input"
              >
                {CREW_ROLES.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.number}. {role.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Schema-Driven Extensible Text & Drive Link Fields */}
            {formSchema.map((field) => {
              const fieldId = `${idPrefix}-extra-${field.key}`;
              const hintId = `${fieldId}-hint`;
              const errId = `${fieldId}-error`;
              return (
                <div key={field.key}>
                  <label
                    htmlFor={fieldId}
                    className="block text-sm font-medium text-[#F0EDE5]"
                  >
                    {field.label}{" "}
                    {field.required ? (
                      <span className="text-[#ED2338]">*</span>
                    ) : (
                      <span className="text-xs font-normal text-[#777777]">
                        (optional)
                      </span>
                    )}
                  </label>
                  {field.hint ? (
                    <p id={hintId} className="mt-0.5 mb-1.5 text-xs text-[#777777]">
                      {field.hint}
                    </p>
                  ) : null}

                  {field.type === "textarea" ? (
                    <textarea
                      id={fieldId}
                      name={`extra_${field.key}`}
                      required={field.required}
                      maxLength={field.maxLength}
                      rows={3}
                      aria-invalid="false"
                      aria-describedby={field.hint ? hintId : undefined}
                      data-error={errId}
                      className="ev-field-input resize-y"
                    />
                  ) : field.type === "select" && field.options?.length ? (
                    <select
                      id={fieldId}
                      name={`extra_${field.key}`}
                      required={field.required}
                      defaultValue=""
                      aria-invalid="false"
                      aria-describedby={field.hint ? hintId : undefined}
                      data-error={errId}
                      className="ev-field-input"
                    >
                      <option value="">Select an option</option>
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={fieldId}
                      name={`extra_${field.key}`}
                      type={field.type === "drive_url" ? "url" : "text"}
                      required={field.required}
                      maxLength={field.maxLength}
                      pattern={
                        field.type === "drive_url"
                          ? "https://(drive|docs|sheets|slides)\\.google\\.com/.+|https://forms\\.gle/.+"
                          : undefined
                      }
                      aria-invalid="false"
                      aria-describedby={field.hint ? hintId : undefined}
                      data-error={errId}
                      className="ev-field-input"
                    />
                  )}

                  <p id={errId} className="ev-error-msg">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {field.type === "drive_url"
                        ? "Error: Enter a valid https://drive.google.com or https://docs.google.com link."
                        : `Error: Please check ${field.label}.`}
                    </span>
                  </p>
                </div>
              );
            })}

            {/* Turnstile Verification */}
            {open ? (
              <div className="pt-1">
                <Turnstile
                  onToken={setTurnstileToken}
                  resetKey={turnstileReset}
                />
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/[0.08] pt-5">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="ev-btn-glass cursor-pointer rounded-full px-5 py-2.5 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="ev-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2.5 text-sm disabled:opacity-60"
              >
                <span>{submitting ? "Submitting..." : "Submit & get QR pass"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
