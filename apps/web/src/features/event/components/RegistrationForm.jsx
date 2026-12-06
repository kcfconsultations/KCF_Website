import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowRight, Lock, LogOut } from "lucide-react";
import {
  containsDisallowedMarkup,
  EVENT_FIELD_LIMITS,
  EVENT_YEARS_OF_STUDY,
  extractRollNoFromEmail,
  sanitizeEventText,
  validateDriveUrl,
} from "@kcf/contracts";
import Turnstile from "../../../shared/components/Turnstile.jsx";
import { CREW_ROLES } from "../data/recruitment.data.js";
import EventSelect from "./EventSelect.jsx";

const VALIDATABLE_SELECTOR =
  "input:not([type='hidden']):not([disabled]):not([readonly]), textarea:not([disabled])";

const YEAR_OPTIONS = EVENT_YEARS_OF_STUDY.map((yr) => ({
  value: yr,
  label: yr,
}));

const DOMAIN_OPTIONS = CREW_ROLES.map((role) => ({
  value: role.id,
  label: `${role.number}. ${role.name}`,
}));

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

function isControlValid(control) {
  if (!control || typeof control.checkValidity !== "function") return true;
  const cleaned = sanitizeEventText(String(control.value || ""));
  if (control.required && !cleaned) return false;
  const minLen = Number(control.getAttribute("minlength"));
  if (cleaned && Number.isFinite(minLen) && minLen > 0 && cleaned.length < minLen) {
    return false;
  }
  const maxLen = Number(control.getAttribute("maxlength"));
  if (cleaned && Number.isFinite(maxLen) && maxLen > 0 && cleaned.length > maxLen) {
    return false;
  }
  if (cleaned && containsDisallowedMarkup(cleaned)) {
    return false;
  }
  if (control.dataset.fieldType === "drive_url" && cleaned) {
    return validateDriveUrl(cleaned) !== null;
  }
  return control.checkValidity();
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
  turnstileRequired = false,
  turnstileToken = "",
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

  const [yearValue, setYearValue] = useState("");
  const [extraSelectValues, setExtraSelectValues] = useState({});
  const [submittedOnce, setSubmittedOnce] = useState(false);
  const [isNativeValid, setIsNativeValid] = useState(false);

  const derivedRollNo = applicant?.email
    ? extractRollNoFromEmail(applicant.email)
    : "";

  const yearInvalid = submittedOnce && !yearValue;
  const domainInvalid = submittedOnce && !roleValue;

  const extraSelectsValid = formSchema.every((field) => {
    if (field.type !== "select" || !field.required) return true;
    return Boolean(extraSelectValues[field.key]);
  });

  const turnstileReady = !turnstileRequired || Boolean(turnstileToken);
  const isFormValid =
    isNativeValid &&
    Boolean(yearValue) &&
    Boolean(roleValue) &&
    extraSelectsValid &&
    turnstileReady;

  // Sync per-field inline validation and native input validity
  useEffect(() => {
    const form = formRef.current;
    if (!form) return undefined;

    const recomputeNativeValidity = () => {
      const controls = form.querySelectorAll(VALIDATABLE_SELECTOR);
      let allValid = true;
      for (const control of controls) {
        if (!isControlValid(control)) {
          allValid = false;
          break;
        }
      }
      setIsNativeValid(allValid);
    };

    const syncControl = (
      control,
      { forceShow = false, shouldAnnounce = false } = {},
    ) => {
      if (!control?.matches?.(VALIDATABLE_SELECTOR)) return;
      const valid = isControlValid(control);
      const alreadyShown =
        control.classList.contains("user-invalid-fallback") ||
        (control.matches?.(":user-invalid") ?? false);

      if (!valid && (forceShow || alreadyShown)) {
        control.classList.add("user-invalid-fallback");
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
      } else if (valid) {
        control.classList.remove("user-invalid-fallback");
        control.setAttribute("aria-invalid", "false");
        linkErrorToDescribedBy(control, false);
        announcedFieldsRef.current.delete(control);
      }
      recomputeNativeValidity();
    };

    const onBlur = (e) =>
      syncControl(e.target, { forceShow: true, shouldAnnounce: true });
    const onInput = (e) =>
      syncControl(e.target, { forceShow: false, shouldAnnounce: false });
    const onChange = (e) =>
      syncControl(e.target, { forceShow: true, shouldAnnounce: true });

    const rafId = window.requestAnimationFrame(recomputeNativeValidity);
    form.addEventListener("blur", onBlur, true);
    form.addEventListener("input", onInput);
    form.addEventListener("change", onChange, true);
    return () => {
      window.cancelAnimationFrame(rafId);
      clearTimeout(announcerTimerRef.current);
      form.removeEventListener("blur", onBlur, true);
      form.removeEventListener("input", onInput);
      form.removeEventListener("change", onChange, true);
    };
  }, [open, formSchema, onAnnounce]);

  function handleFormSubmit(event) {
    event.preventDefault();
    const form = formRef.current;
    if (!form) return;

    setSubmittedOnce(true);

    const controls = form.querySelectorAll(VALIDATABLE_SELECTOR);
    let firstInvalidEl = null;

    for (const control of controls) {
      const valid = isControlValid(control);
      if (!valid) {
        control.classList.add("user-invalid-fallback");
        control.setAttribute("aria-invalid", "true");
        linkErrorToDescribedBy(control, true);
        if (!firstInvalidEl) firstInvalidEl = control;
      } else {
        control.classList.remove("user-invalid-fallback");
        control.setAttribute("aria-invalid", "false");
        linkErrorToDescribedBy(control, false);
      }
    }

    if (!yearValue) {
      const yearBtn = document.getElementById(`${idPrefix}-year`);
      if (!firstInvalidEl && yearBtn) firstInvalidEl = yearBtn;
    }

    if (!roleValue) {
      const domainBtn = document.getElementById(`${idPrefix}-domain`);
      if (!firstInvalidEl && domainBtn) firstInvalidEl = domainBtn;
    }

    for (const field of formSchema) {
      if (field.type === "select" && field.required && !extraSelectValues[field.key]) {
        const extraBtn = document.getElementById(`${idPrefix}-extra-${field.key}`);
        if (!firstInvalidEl && extraBtn) firstInvalidEl = extraBtn;
      }
    }

    if (firstInvalidEl || !yearValue || !roleValue || !extraSelectsValid) {
      if (firstInvalidEl) {
        firstInvalidEl.focus();
        firstInvalidEl.scrollIntoView?.({ behavior: "smooth", block: "center" });
      }
      onAnnounce?.("Please fix the highlighted fields before submitting.");
      return;
    }

    if (!turnstileReady) {
      onAnnounce?.("Please complete the verification check before submitting.");
      return;
    }

    onSubmit(new FormData(form));
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleFormSubmit}
      className="space-y-5"
      data-part="application-form"
    >
      {/* Top Sign Out Action */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onSignOut}
          disabled={authBusy || submitting}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#A3A3A3] transition-colors hover:text-[#F0EDE5] disabled:opacity-50"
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

      {/* Row 1: Full Name (editable) | Roll Number (locked) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${idPrefix}-name`}
            className="mb-1.5 flex items-center gap-1 text-sm font-medium text-[#F0EDE5]"
          >
            <span>Full Name</span>
            <span className="text-[#ED2338]">*</span>
          </label>
          <input
            id={`${idPrefix}-name`}
            name="fullName"
            type="text"
            required
            minLength={EVENT_FIELD_LIMITS.fullNameMin}
            maxLength={EVENT_FIELD_LIMITS.fullNameMax}
            defaultValue={applicant?.name || ""}
            autoComplete="name"
            aria-invalid="false"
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
            className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#F0EDE5]"
          >
            <span>Roll Number</span>
            <Lock className="h-3.5 w-3.5 text-[#777777]" aria-hidden="true" />
          </label>
          <input
            id={`${idPrefix}-roll`}
            type="text"
            value={derivedRollNo}
            disabled
            readOnly
            className="ev-field-input ev-field-locked ev-mono"
          />
        </div>
      </div>

      {/* Row 2: Year of Study (editable) | Email Address (locked) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${idPrefix}-year`}
            className="mb-1.5 flex items-center gap-1 text-sm font-medium text-[#F0EDE5]"
          >
            <span>Year of Study</span>
            <span className="text-[#ED2338]">*</span>
          </label>
          <EventSelect
            id={`${idPrefix}-year`}
            name="yearOfStudy"
            value={yearValue}
            onChange={setYearValue}
            options={YEAR_OPTIONS}
            placeholder="SELECT YOUR YEAR"
            invalid={yearInvalid}
            errorId={`${idPrefix}-year-error`}
          />
          {yearInvalid ? (
            <p
              id={`${idPrefix}-year-error`}
              className="mt-1.5 flex items-start gap-1.5 text-sm leading-snug text-[#f87171]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>Error: Please select your year of study.</span>
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-email`}
            className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#F0EDE5]"
          >
            <span>Email Address</span>
            <Lock className="h-3.5 w-3.5 text-[#777777]" aria-hidden="true" />
          </label>
          <input
            id={`${idPrefix}-email`}
            name="email"
            type="email"
            value={applicant?.email || ""}
            readOnly
            className="ev-field-input ev-field-locked"
          />
        </div>
      </div>

      {/* Domain Selector */}
      <div>
        <label
          htmlFor={`${idPrefix}-domain`}
          className="mb-1.5 block text-sm font-medium text-[#F0EDE5]"
        >
          Domain <span className="text-[#ED2338]">*</span>
        </label>
        <EventSelect
          id={`${idPrefix}-domain`}
          name="domain"
          value={roleValue}
          onChange={(next) => onRoleChange?.(next)}
          options={DOMAIN_OPTIONS}
          placeholder="SELECT YOUR DOMAIN"
          invalid={domainInvalid}
          errorId={`${idPrefix}-domain-error`}
        />
        {domainInvalid ? (
          <p
            id={`${idPrefix}-domain-error`}
            className="mt-1.5 flex items-start gap-1.5 text-sm leading-snug text-[#f87171]"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>Error: Please select your domain.</span>
          </p>
        ) : null}
      </div>

      {/* Schema-Driven Extensible Text & Drive Link Fields */}
      {formSchema.map((field) => {
        const fieldId = `${idPrefix}-extra-${field.key}`;
        const hintId = `${fieldId}-hint`;
        const errId = `${fieldId}-error`;
        const cleanHint = field.hint
          ? field.hint
              .replace(/^optional\s*[—–-]\s*/i, "")
              .replace(/^[a-z]/, (c) => c.toUpperCase())
          : "";
        const selectVal = extraSelectValues[field.key] || "";
        const selectInvalid =
          field.type === "select" &&
          field.required &&
          submittedOnce &&
          !selectVal;

        return (
          <div key={field.key}>
            <label
              htmlFor={fieldId}
              className={`block text-sm font-medium text-[#F0EDE5] ${
                cleanHint ? "mb-0.5" : "mb-1.5"
              }`}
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
            {cleanHint ? (
              <p id={hintId} className="mb-1.5 text-xs text-[#777777]">
                {cleanHint}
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
                aria-describedby={cleanHint ? hintId : undefined}
                data-error={errId}
                className="ev-field-input resize-y"
              />
            ) : field.type === "select" && field.options?.length ? (
              <EventSelect
                id={fieldId}
                name={`extra_${field.key}`}
                value={selectVal}
                onChange={(next) =>
                  setExtraSelectValues((prev) => ({
                    ...prev,
                    [field.key]: next,
                  }))
                }
                options={field.options.map((opt) => ({
                  value: opt,
                  label: opt,
                }))}
                placeholder={`SELECT YOUR ${field.label.toUpperCase()}`}
                invalid={selectInvalid}
                errorId={errId}
                describedBy={cleanHint ? hintId : undefined}
              />
            ) : (
              <input
                id={fieldId}
                name={`extra_${field.key}`}
                type="text"
                inputMode={field.type === "drive_url" ? "url" : undefined}
                required={field.required}
                maxLength={field.maxLength}
                data-field-type={field.type}
                aria-invalid="false"
                aria-describedby={cleanHint ? hintId : undefined}
                data-error={errId}
                className="ev-field-input"
              />
            )}

            {field.type === "select" ? (
              selectInvalid ? (
                <p
                  id={errId}
                  className="mt-1.5 flex items-start gap-1.5 text-sm leading-snug text-[#f87171]"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Error: Please select {field.label}.</span>
                </p>
              ) : null
            ) : (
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
            )}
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
          className="ev-btn-glass cursor-pointer rounded-md px-5 py-2.5 text-sm"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || !turnstileReady}
          data-ready={isFormValid ? "true" : "false"}
          data-part="registration-submit-btn"
          className={
            isFormValid || submitting
              ? "ev-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-md px-6 py-2.5 text-sm disabled:opacity-60"
              : "inline-flex cursor-pointer items-center gap-2 rounded-md border border-white/[0.1] bg-[#2A2A2A] px-6 py-2.5 text-sm font-medium text-[#777777] transition-colors hover:bg-[#333333] hover:text-[#A3A3A3] disabled:cursor-not-allowed disabled:opacity-60"
          }
        >
          <span>
            {submitting
              ? "Submitting..."
              : !turnstileReady
                ? "Complete verification..."
                : "Submit & get QR pass"}
          </span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
