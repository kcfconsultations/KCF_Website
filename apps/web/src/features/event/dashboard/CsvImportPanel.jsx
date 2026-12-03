import React from "react";

export default function CsvImportPanel({
  importText,
  onImportTextChange,
  onFileUpload,
  dryRunResult,
  importing,
  onDryRun,
  onCommit,
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-white/[0.1] bg-[var(--ev-dash-surface)] p-6">
      <h3 className="ev-heading-font text-lg font-medium text-[var(--ev-dash-ink)]">
        Import Selected Students (CSV Fallback)
      </h3>
      <p className="text-sm text-[var(--ev-dash-muted)]">
        Upload a CSV exported from Excel/Sheets or paste Roll Numbers / Emails
        below. Always preview with Dry-Run before committing.
      </p>

      <input
        type="file"
        accept=".csv,text/csv"
        onChange={onFileUpload}
        className="block text-sm text-[#cbd5e1] file:mr-3 file:rounded-full file:border file:border-white/15 file:bg-white/5 file:px-4 file:py-1.5 file:text-xs file:text-[#fafafa]"
      />

      <textarea
        rows={4}
        value={importText}
        onChange={(e) => onImportTextChange(e.target.value)}
        placeholder="Paste CSV rows or roll numbers / emails (one per line)..."
        className="ev-field-input ev-mono text-xs"
      />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={importing}
          onClick={onDryRun}
          className="ev-btn-glass cursor-pointer rounded-full px-4 py-2 text-xs"
        >
          {importing ? "Checking..." : "Preview Dry-Run"}
        </button>

        {dryRunResult ? (
          <button
            type="button"
            disabled={importing || dryRunResult.toNominateCount === 0}
            onClick={onCommit}
            className="ev-btn-primary cursor-pointer rounded-full px-5 py-2 text-xs disabled:opacity-50"
          >
            Confirm &amp; Nominate {dryRunResult.toNominateCount} Student(s)
          </button>
        ) : null}
      </div>

      {dryRunResult ? (
        <div className="rounded-xl border border-white/10 bg-[var(--ev-dash-well)] p-4 text-xs text-[#cbd5e1]">
          <p>
            Matched: <strong>{dryRunResult.matchedCount}</strong> · Newly
            nominated:{" "}
            <strong className="text-emerald-300">
              {dryRunResult.toNominateCount}
            </strong>{" "}
            · Already nominated:{" "}
            <strong>{dryRunResult.alreadyNominatedCount}</strong> · Unmatched:{" "}
            <strong className="text-[#f87171]">
              {dryRunResult.unmatched.length}
            </strong>
          </p>
          {dryRunResult.unmatched.length > 0 ? (
            <p className="mt-2 text-[#fca5a5]">
              Unmatched tokens: {dryRunResult.unmatched.join(", ")}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
