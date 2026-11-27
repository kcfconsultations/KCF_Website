import React from "react";
import { Trash2 } from "lucide-react";
export default function SimulatorOptionEditor({
  opt,
  oIdx,
  locked,
  onChange,
  onRemove,
}) {
  return (
    <div className="p-3 rounded-md border border-[var(--member-line)] bg-[var(--member-surface)] space-y-2.5">
      <div className="flex items-start gap-3">
        <label className="flex-1 space-y-1 block">
          <span className="text-[10px] font-mono text-[var(--member-muted)] uppercase tracking-wider">
            Option {oIdx + 1} Description
          </span>
          <textarea
            rows={2}
            placeholder="Candidate option text..."
            value={opt.text || ""}
            disabled={locked}
            onChange={(e) => onChange("text", e.target.value)}
            className="w-full text-xs bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-md p-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none resize-y"
          />
        </label>

        <div className="flex flex-col items-end gap-2 pt-4 shrink-0">
          <label
            className="inline-flex items-center gap-1.5 cursor-pointer"
            aria-label={`Option ${oIdx + 1} correctness`}
          >
            <input
              type="checkbox"
              checked={Boolean(opt.correct)}
              disabled={locked}
              onChange={(e) => onChange("correct", e.target.checked)}
              className="rounded border-[var(--member-line)] text-[var(--member-accent)] focus:ring-0"
            />
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                opt.correct
                  ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400"
                  : "bg-[var(--member-surface-elevated)] text-[var(--member-muted)] border-[var(--member-line)]"
              }`}
            >
              {opt.correct ? "OPTIMAL" : "SUB-OPTIMAL"}
            </span>
          </label>

          <button
            type="button"
            disabled={locked}
            onClick={() => onRemove()}
            className="p-1 rounded text-[var(--member-muted)] hover:text-red-500 transition-colors"
            title="Remove option"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <label className="space-y-1 block">
        <span className="text-[10px] font-mono text-[var(--member-muted)] uppercase tracking-wider">
          Consultant Debrief / Rationale
        </span>
        <input
          type="text"
          placeholder="Feedback displayed when candidate selects this branch..."
          value={opt.feedback || ""}
          disabled={locked}
          onChange={(e) => onChange("feedback", e.target.value)}
          className="w-full text-xs bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-md px-2.5 py-1.5 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
        />
      </label>
    </div>
  );
}
