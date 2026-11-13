import React, { useState, useEffect, useCallback } from "react";
import { Check, AlertCircle, Info } from "lucide-react";
import { registerToastDispatcher } from "./toast.js";

export default function AppleToast() {
  const [activeToast, setActiveToast] = useState(null);
  const [animatingOut, setAnimatingOut] = useState(false);

  const dismiss = useCallback(() => {
    setAnimatingOut(true);
    setTimeout(() => {
      setActiveToast(null);
      setAnimatingOut(false);
    }, 250);
  }, []);

  const triggerToast = useCallback(
    ({ type = "success", title, message }) => {
      setActiveToast({
        id: Date.now(),
        type,
        title: title || (type === "error" ? "Action Failed" : "Success"),
        message,
      });
      setAnimatingOut(false);
    },
    [],
  );

  useEffect(() => {
    registerToastDispatcher(triggerToast);
    const handleEvent = (e) => {
      if (e.detail) triggerToast(e.detail);
    };
    window.addEventListener("kcf-apple-toast", handleEvent);
    return () => {
      registerToastDispatcher(null);
      window.removeEventListener("kcf-apple-toast", handleEvent);
    };
  }, [triggerToast]);

  useEffect(() => {
    if (!activeToast || animatingOut) return;
    const timer = setTimeout(() => {
      dismiss();
    }, 3500);
    return () => clearTimeout(timer);
  }, [activeToast, animatingOut, dismiss]);

  if (!activeToast) return null;

  const isSuccess = activeToast.type === "success";
  const isError = activeToast.type === "error";

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-5 left-1/2 -translate-x-1/2 z-[9999] pointer-events-none select-none max-w-sm sm:max-w-md w-auto px-4"
    >
      <div
        role="button"
        tabIndex={0}
        onClick={dismiss}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            dismiss();
          }
        }}
        className={`pointer-events-auto cursor-pointer flex items-center gap-3 px-4 py-2.5 rounded-full shadow-[0_16px_40px_-6px_rgba(0,0,0,0.5),0_0_0_1px_rgba(255,255,255,0.1)] backdrop-blur-2xl transition-all duration-300 ease-out bg-[var(--member-surface-elevated)] border border-[var(--member-line-strong)] text-[var(--member-ink)] ${
          animatingOut
            ? "-translate-y-8 opacity-0 scale-95"
            : "translate-y-0 opacity-100 scale-100"
        }`}
        style={{
          boxShadow:
            "0 20px 48px -8px rgba(0,0,0,0.45), 0 0 0 1px var(--member-line)",
        }}
      >
        {/* Status Icon consuming strict semantic palette tokens */}
        <div
          className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
          style={{
            background: isSuccess
              ? "var(--member-success-bg)"
              : isError
                ? "var(--member-danger-bg)"
                : "var(--member-tint)",
            color: isSuccess
              ? "var(--member-success-ink)"
              : isError
                ? "var(--member-danger-ink)"
                : "var(--member-accent)",
            border: `1px solid ${
              isSuccess
                ? "var(--member-success-border)"
                : isError
                  ? "var(--member-danger-border)"
                  : "var(--member-accent-border)"
            }`,
          }}
        >
          {isSuccess ? (
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
          ) : isError ? (
            <AlertCircle className="w-3.5 h-3.5 stroke-[2.5]" />
          ) : (
            <Info className="w-3.5 h-3.5 stroke-[2.5]" />
          )}
        </div>

        {/* Content */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2 text-left truncate pr-1">
          <span className="text-xs font-bold font-mono tracking-tight text-[var(--member-ink)] whitespace-nowrap">
            {activeToast.title}
          </span>
          {activeToast.message && (
            <span className="text-[11px] text-[var(--member-muted)] truncate max-w-[220px] sm:max-w-[280px]">
              {activeToast.message}
            </span>
          )}
        </div>

        {/* Appropriate Sleek Dismiss Action */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            dismiss();
          }}
          className="ml-auto text-[11px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-[var(--member-surface)] border border-[var(--member-line)] text-[var(--member-muted)] hover:text-[var(--member-ink)] hover:border-[var(--member-line-strong)] hover:bg-[var(--member-surface-elevated)] transition-all shrink-0 select-none shadow-xs"
          aria-label="Dismiss notification"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
