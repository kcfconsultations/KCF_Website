import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
} from "lucide-react";
import { DASHBOARD_SEARCH_PLACEHOLDER } from "./dashboard.utils.js";

export function DashboardSearchInput({
  value,
  onChange,
  ariaLabel,
  placeholder = DASHBOARD_SEARCH_PLACEHOLDER,
  className = "",
}) {
  return (
    <div
      className={`flex h-[38px] items-center gap-2.5 rounded-xl border border-white/[0.1] bg-[#111111] px-3 transition-colors focus-within:border-[#ED2338]/70 focus-within:ring-2 focus-within:ring-[#ED2338]/20 ${className}`}
    >
      <Search className="h-4 w-4 shrink-0 text-[#71717a]" aria-hidden="true" />
      <input
        type="search"
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{ outline: "none", boxShadow: "none" }}
        className="w-full border-0 bg-transparent text-sm text-[#F0EDE5] placeholder-[#777777] outline-none focus:outline-none focus-visible:outline-none"
      />
    </div>
  );
}

export function DashboardRefreshButton({ onClick, className = "" }) {
  const [spinCount, setSpinCount] = useState(0);

  function handleClick() {
    setSpinCount((s) => s + 1);
    onClick?.();
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`ev-btn-glass inline-flex h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs ${className}`}
    >
      <RefreshCw
        className="h-3.5 w-3.5 transition-transform duration-[750ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ transform: `rotate(${spinCount * 360}deg)` }}
        aria-hidden="true"
      />
      <span>Refresh</span>
    </button>
  );
}

export function MarkPresentButton({
  busy = false,
  onClick,
  size = "sm",
  label = "Mark present",
  busyLabel = "Saving…",
}) {
  const Icon = size === "lg" ? CheckCircle2 : UserCheck;
  const sizeClass =
    size === "lg"
      ? "gap-2 px-6 py-3 text-sm hover:border-emerald-400/80 hover:shadow-[0_0_22px_rgba(52,211,153,0.4)]"
      : "gap-1.5 px-3 py-1 text-xs hover:border-emerald-400/70 hover:shadow-[0_0_18px_rgba(52,211,153,0.35)]";

  return (
    <button
      type="button"
      disabled={busy}
      onClick={onClick}
      className={`inline-flex cursor-pointer items-center rounded-full border border-white/[0.12] bg-white/[0.04] font-medium text-[#D4D4D4] transition-all duration-200 hover:bg-emerald-500/20 hover:text-emerald-200 disabled:opacity-50 ${sizeClass}`}
    >
      <Icon
        className={size === "lg" ? "h-4 w-4" : "h-3.5 w-3.5"}
        aria-hidden="true"
      />
      <span>{busy ? busyLabel : label}</span>
    </button>
  );
}

export function DeleteIconButton({ onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-red-500/35 bg-red-600/12 text-[#fca5a5] transition-colors hover:bg-red-600/25 hover:text-white"
    >
      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );
}

export function FeedbackBanner({ type = "error", message }) {
  if (!message) return null;
  const isError = type === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      className={`flex items-center gap-2 rounded-xl border p-4 text-sm ${
        isError
          ? "border-red-500/40 bg-red-600/15 text-[#fca5a5]"
          : "border-emerald-500/40 bg-emerald-600/15 text-emerald-300"
      }`}
    >
      {isError ? (
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <span>{message}</span>
    </div>
  );
}
