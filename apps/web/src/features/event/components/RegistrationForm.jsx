import React, { useEffect, useRef } from "react";
import {
  AlertCircle,
  ArrowRight,
  Lock,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import {
  EVENT_YEARS_OF_STUDY,
  extractRollNoFromEmail,
  KIIT_EMAIL_DOMAIN,
} from "@kcf/contracts";
import Turnstile from "../../../shared/components/Turnstile.jsx";
import { CREW_ROLES } from "../data/recruitment.data.js";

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

export default function RegistrationForm({
  open,
  idPrefix,
  applicant,
  roleValue,
  onRoleChange,
  formSchema,
  submitError,
  submitting,
  authBusy,
  turnstileReset,
  onTurnstileToken,
  onSignOut,
  onCancel,
  onSubmit,
  onAnnounce,
}) {
  const formRef = useRef(null);
  const announcerTimerRef = useRef(null);
  const announcedFieldsRef = useRef(new WeakSet());

  const derivedRollNo = applicant?.email
    ? extractRollNoFromEmail(applicant.email)
    : "";

  // Sync aria-invalid and dynamic aria-describedby with :user-invalid
  useEffect(() => {
    const form = formRef.current;
    if (!form) return undefined;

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
              onAnnounce?.(errorEl.textContent?.trim() || "");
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
  }, [open, onAnnounce]);

  function handleFormSubmit(event) {
    event.preventDefault();
    const form = formRef.current;
    if (!form || !form.reportValidity()) return;
    onSubmit(new FormData(form));
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleFormSubmit}
      className="space-y-5"
      data-part="application-form"
    >
      {/* Verified KIIT Account Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#4ade80]/25 bg-[#166534]/12 px-4 py-2.5 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <ShieldCheck
            className="h-4 w-4 shrink-0 text-[#4ade80]"
            aria-hidden="true"
          />
          <span className="truncate font-medium text-[#F0EDE5]">
            {applicant?.email}
          </span>
          <span className="ev-mono rounded-md border border-white/[0.1] bg-[#0D0D0D] px-2 py-0.5 text-[11px] text-[#D4D4D4]">
            {derivedRollNo}
          </span>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          disabled={authBusy || submitting}
          className="inline-flex cursor-pointer items-center gap-1.5 text-[#A3A3A3] transition-colors hover:text-[#F0EDE5] disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>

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
          <p
            id={`${idPrefix}-name-hint`}
            className="mt-0.5 mb-1.5 text-xs text-[#777777]"
          >
            Your full name as on KIIT ID.
          </p>
          <input
            id={`${idPrefix}-name`}
            name="fullName"
            type="text"
            required
            minLength={2}
            maxLength={120}
            defaultValue={applicant?.name || ""}
            autoComplete="name"
            aria-invalid="false"
            aria-describedby={`${idPrefix}-name-hint`}
            data-error={`${idPrefix}-name-error`}
            className="ev-field-input"
          />
          <p id={`${idPrefix}-name-error`} className="ev-error-msg">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>Error: Enter your full name (2–120 characters).</span>
          </p>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-roll`}
            className="flex items-center gap-1.5 text-sm font-medium text-[#F0EDE5]"
          >
            <span>Roll Number</span>
            <Lock className="h-3.5 w-3.5 text-[#777777]" aria-hidden="true" />
          </label>
          <p
            id={`${idPrefix}-roll-hint`}
            className="mt-0.5 mb-1.5 text-xs text-[#777777]"
          >
            Locked to your @{KIIT_EMAIL_DOMAIN} email prefix.
          </p>
          <input
            id={`${idPrefix}-roll`}
            type="text"
            value={derivedRollNo}
            disabled
            readOnly
            aria-describedby={`${idPrefix}-roll-hint`}
            className="ev-field-input ev-field-locked ev-mono"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${idPrefix}-email`}
            className="flex items-center gap-1.5 text-sm font-medium text-[#F0EDE5]"
          >
            <span>Email Address</span>
            <Lock className="h-3.5 w-3.5 text-[#777777]" aria-hidden="true" />
          </label>
          <p
            id={`${idPrefix}-email-hint`}
            className="mt-0.5 mb-1.5 text-xs text-[#777777]"
          >
            Locked to your verified KIIT account.
          </p>
          <input
            id={`${idPrefix}-email`}
            name="email"
            type="email"
            value={applicant?.email || ""}
            readOnly
            aria-describedby={`${idPrefix}-email-hint`}
            className="ev-field-input ev-field-locked"
          />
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
          One domain per applicant. Submissions cannot be changed later.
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
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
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
          <Turnstile onToken={onTurnstileToken} resetKey={turnstileReset} />
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/[0.08] pt-5">
        <button
          type="button"
          onClick={onCancel}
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
  );
}
