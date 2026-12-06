import React, { useEffect, useId, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";
import {
  DEFAULT_EVENT_EXTRA_FIELDS,
  DOMAIN_ID_TO_NAME,
  KIIT_EMAIL_DOMAIN,
} from "@kcf/contracts";
import { CREW_ROLES } from "../data/recruitment.data.js";
import { useNativeDialog } from "../hooks/useNativeDialog.js";
import { createRequestId } from "../lib/request-id.js";
import {
  fetchApplicantEventState,
  fetchEventConfig,
  signOutApplicant,
  startApplicantGoogleSignIn,
  submitRecruitmentApplication,
} from "../services/recruitment-client.js";
import ApplicantAuthGate from "./ApplicantAuthGate.jsx";
import RegistrationForm from "./RegistrationForm.jsx";
import RegistrationReceiptView from "./RegistrationReceiptView.jsx";

function isLocalDevHost() {
  return (
    Boolean(import.meta.env.DEV) ||
    (typeof window !== "undefined" &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1" ||
        window.location.hostname === "[::1]" ||
        window.location.hostname.endsWith(".local") ||
        window.location.hostname.endsWith(".localhost")))
  );
}

function formatAuthErrorCode(code) {
  if (code === "kiit_only") {
    return `Only official @${KIIT_EMAIL_DOMAIN} Google accounts can register. Please switch to your KIIT email.`;
  }
  if (code === "cancelled") {
    return "Google sign-in was cancelled. Sign in with your @kiit.ac.in account to continue.";
  }
  if (code === "oauth_failed") {
    return "Could not verify your Google sign-in. Please try again.";
  }
  return "";
}

/**
 * Auth-gated native <dialog> Recruitment Application & QR Pass Dossier.
 * Orchestrates session state across ApplicantAuthGate, RegistrationForm, and RegistrationReceiptView.
 */
export default function ApplicationDialog({
  open,
  roleId: selectedRoleId,
  onRoleChange,
  initialAuthError = "",
  onClearAuthError,
  onRegistrationChange,
  onClose,
}) {
  const dialogRef = useRef(null);
  const requestIdRef = useRef(createRequestId());
  const idPrefix = useId();
  const titleId = `${idPrefix}-title`;

  const roleValue = selectedRoleId || "";
  const [formSchema, setFormSchema] = useState(DEFAULT_EVENT_EXTRA_FIELDS);
  const [registrationOpen, setRegistrationOpen] = useState(true);

  const [authStatus, setAuthStatus] = useState("checking"); // "checking" | "unauthenticated" | "authenticated"
  const [applicant, setApplicant] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [loginTurnstileToken, setLoginTurnstileToken] = useState("");
  const [loginTurnstileReset, setLoginTurnstileReset] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const isLocalHost = isLocalDevHost();
  const needsLoginTurnstile =
    Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY) && !isLocalHost;

  useNativeDialog(dialogRef, open);

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    Promise.allSettled([
      fetchEventConfig(),
      fetchApplicantEventState(),
    ]).then(([cfgResult, meResult]) => {
      if (!active) return;
      if (cfgResult.status === "fulfilled") {
        const cfg = cfgResult.value;
        if (Array.isArray(cfg?.formSchema) && cfg.formSchema.length > 0) {
          setFormSchema(cfg.formSchema);
        }
        if (typeof cfg?.registrationOpen === "boolean") {
          setRegistrationOpen(cfg.registrationOpen);
        }
      }

      if (meResult.status === "fulfilled") {
        setApplicant(meResult.value.applicant);
        setReceipt(meResult.value.registration || null);
        onRegistrationChange?.(Boolean(meResult.value.registration));
        setAuthStatus("authenticated");
        setAuthError("");
        setSubmitError("");
        onClearAuthError?.();
      } else {
        setApplicant(null);
        setReceipt(null);
        onRegistrationChange?.(false);
        setAuthStatus("unauthenticated");
        const err = meResult.reason;
        if (initialAuthError) {
          setAuthError(formatAuthErrorCode(initialAuthError));
        } else if (err?.status && err.status !== 401) {
          setAuthError(err.message || "Unable to check your KIIT session.");
        } else {
          setAuthError("");
        }
      }
    });
    return () => {
      active = false;
    };
  }, [open, initialAuthError, onClearAuthError, onRegistrationChange]);

  function handleDialogClose() {
    const dialog = dialogRef.current;
    if (dialog) dialog.returnValue = "";
    onClose();
  }

  async function handleGoogleSignIn() {
    setAuthError("");
    onClearAuthError?.();
    setAuthBusy(true);
    try {
      const token = isLocalHost ? "local-dev-bypass" : loginTurnstileToken;
      const res = await startApplicantGoogleSignIn({
        roleId: roleValue,
        turnstileToken: token,
      });
      if (res?.url) {
        window.location.assign(res.url);
      } else {
        setAuthError("Could not start Google sign-in. Please try again.");
        setAuthBusy(false);
      }
    } catch (err) {
      setAuthError(
        err?.message || "Could not start Google sign-in. Please try again.",
      );
      setLoginTurnstileReset((k) => k + 1);
      setLoginTurnstileToken("");
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    setAuthBusy(true);
    try {
      await signOutApplicant();
      setApplicant(null);
      setReceipt(null);
      onRegistrationChange?.(false);
      setSubmitError("");
      setAuthError("");
      setAuthStatus("unauthenticated");
      requestIdRef.current = createRequestId();
      setLoginTurnstileReset((k) => k + 1);
      setLoginTurnstileToken("");
      setTurnstileReset((k) => k + 1);
      setTurnstileToken("");
      setLiveAnnouncement("Signed out of your KIIT account.");
    } catch (err) {
      setSubmitError(err?.message || "Could not sign out. Please try again.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSubmit(fd) {
    if (!applicant?.email) return;
    setSubmitError("");

    const extraFields = {};
    for (const field of formSchema) {
      extraFields[field.key] = String(fd.get(`extra_${field.key}`) || "").trim();
    }

    const selectedDomainId = String(fd.get("domain") || roleValue || "");
    const domainName =
      DOMAIN_ID_TO_NAME[selectedDomainId] ||
      CREW_ROLES.find((r) => r.id === selectedDomainId)?.name ||
      "";

    setSubmitting(true);
    try {
      // NO `rollNo` field is sent — backend extracts rollNo from the verified session email.
      const saved = await submitRecruitmentApplication({
        fullName: String(fd.get("fullName") || ""),
        email: applicant.email,
        yearOfStudy: String(fd.get("yearOfStudy") || ""),
        domain: domainName,
        extraFields,
        website: String(fd.get("website") || ""),
        turnstileToken,
        requestId: requestIdRef.current,
      });
      setReceipt(saved);
      onRegistrationChange?.(true);
      requestIdRef.current = createRequestId();
      setLiveAnnouncement(
        `Registration confirmed. Operative code ${saved.shortCode} assigned for ${saved.domain}.`,
      );
    } catch (err) {
      if (err?.status === 401) {
        setApplicant(null);
        setReceipt(null);
        onRegistrationChange?.(false);
        setAuthStatus("unauthenticated");
        setAuthError(
          err.message || "Your session expired. Please sign in again.",
        );
      } else {
        setSubmitError(
          err?.message ||
            "Could not complete registration. Please check your details and try again.",
        );
      }
      setTurnstileReset((k) => k + 1);
      setTurnstileToken("");
    } finally {
      setSubmitting(false);
    }
  }

  const headerTitle =
    authStatus === "checking"
      ? "Verifying access."
      : authStatus === "unauthenticated"
        ? "Join the KCF crew."
        : receipt
          ? "Your recruitment pass."
          : "Join the KCF crew.";

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      data-component="event-application-dialog"
      data-view={receipt ? "receipt" : "form"}
      className="kcf-event-dialog"
    >
      {/* Top Dossier Header */}
      <div
        className={`flex items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0D0D0D] ${
          receipt ? "px-5 py-4" : "px-6 py-5"
        }`}
      >
        <h2
          id={titleId}
          className="ev-heading-font text-2xl font-medium tracking-tight text-[#F0EDE5]"
        >
          {headerTitle}
        </h2>

        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close application dossier"
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/[0.1] bg-white/[0.04] text-[#777777] transition-colors hover:border-[#ED2338]/40 hover:text-[#F0EDE5]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div
        className={`overflow-y-auto ${receipt ? "px-5 py-5" : "px-6 py-6"}`}
      >
        <div aria-live="polite" className="ev-sr-only">
          {liveAnnouncement}
        </div>

        {authStatus === "checking" ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <Loader2
              className="h-6 w-6 animate-spin text-[#ED2338]"
              aria-hidden="true"
            />
            <p className="text-sm text-[#A3A3A3]">
              Checking your @{KIIT_EMAIL_DOMAIN} session…
            </p>
          </div>
        ) : authStatus === "unauthenticated" ? (
          <ApplicantAuthGate
            open={open}
            authError={authError}
            authBusy={authBusy}
            needsLoginTurnstile={needsLoginTurnstile}
            loginTurnstileToken={loginTurnstileToken}
            loginTurnstileReset={loginTurnstileReset}
            onLoginTurnstileToken={setLoginTurnstileToken}
            onSignIn={handleGoogleSignIn}
          />
        ) : receipt ? (
          <RegistrationReceiptView
            receipt={receipt}
            authBusy={authBusy}
            onSignOut={handleSignOut}
            onContactPoc={() => {
              dialogRef.current?.close();
              window.dispatchEvent(new CustomEvent("kcf-open-poc"));
              window.requestAnimationFrame(() => {
                const target =
                  document.querySelector('[data-part="event-poc-card"]') ||
                  document.getElementById("faq");
                target?.scrollIntoView({ behavior: "smooth", block: "center" });
              });
            }}
          />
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
          <RegistrationForm
            open={open}
            idPrefix={idPrefix}
            applicant={applicant}
            roleValue={roleValue}
            onRoleChange={onRoleChange}
            formSchema={formSchema}
            submitError={submitError}
            submitting={submitting}
            authBusy={authBusy}
            turnstileRequired={needsLoginTurnstile}
            turnstileToken={turnstileToken}
            turnstileReset={turnstileReset}
            onTurnstileToken={setTurnstileToken}
            onSignOut={handleSignOut}
            onCancel={() => dialogRef.current?.close()}
            onSubmit={handleSubmit}
            onAnnounce={setLiveAnnouncement}
          />
        )}
      </div>
    </dialog>
  );
}
