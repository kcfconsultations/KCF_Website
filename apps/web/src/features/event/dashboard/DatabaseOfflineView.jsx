import React from "react";
import { Download, Loader2, RefreshCw, ServerOff } from "lucide-react";
import { downloadCachedSnapshotCsv } from "./dashboard-connection.js";
import { showEventToast } from "./event-toast.js";

function formatCachedTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function DatabaseOfflineView({
  reason = "",
  retrying = false,
  onRetry,
  cachedCount = 0,
  cachedAt = null,
}) {
  const formattedTime = formatCachedTime(cachedAt);

  function handleExportCsv() {
    const ok = downloadCachedSnapshotCsv();
    if (ok) {
      showEventToast({
        type: "success",
        title: "CSV exported",
        message: `${cachedCount} cached ${cachedCount === 1 ? "record" : "records"} downloaded.`,
      });
    }
  }

  return (
    <div
      data-component="event-db-offline"
      role="alert"
      className="mx-auto my-10 w-full max-w-md rounded-[14px] border border-white/[0.08] bg-[var(--ev-dash-surface)] p-9 shadow-[0_12px_48px_rgba(0,0,0,0.3)]"
    >
      <span
        className="mb-6 inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#ED2338]/30 bg-[#ED2338]/12 text-[#f87171]"
        aria-hidden="true"
      >
        <ServerOff className="h-5 w-5" />
      </span>

      <p className="ev-mono text-[11px] font-semibold tracking-[0.12em] text-[#f87171] uppercase">
        Connection lost
      </p>

      <h1 className="mt-1.5 text-[24px] leading-[1.25] font-semibold tracking-[-0.03em] text-white">
        Database unavailable
      </h1>

      <p className="mt-3 text-[13px] leading-relaxed text-[var(--ev-dash-muted)]">
        Unable to reach the event database. Live actions are paused until the
        connection is restored.
      </p>

      {reason ? (
        <p className="ev-mono mt-4 rounded-lg border border-white/[0.07] bg-[var(--ev-dash-well)] px-3 py-2 text-[11px] text-[#cbd5e1]">
          {reason}
        </p>
      ) : null}

      <div className="mt-6 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          data-part="db-offline-retry"
          className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#dc2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#b91c1c] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {retrying ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{retrying ? "Reconnecting" : "Retry connection"}</span>
        </button>

        {cachedCount > 0 ? (
          <button
            type="button"
            onClick={handleExportCsv}
            data-part="db-offline-export-csv"
            className="ev-btn-glass inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-[13px] font-medium"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>
              Export cached CSV ({cachedCount})
            </span>
          </button>
        ) : null}
      </div>

      {cachedCount > 0 ? (
        <p className="mt-4 text-[11px] text-[var(--ev-dash-muted)]">
          {cachedCount} cached {cachedCount === 1 ? "record" : "records"}
          {formattedTime ? ` from ${formattedTime}` : ""} available for offline
          export.
        </p>
      ) : null}
    </div>
  );
}
