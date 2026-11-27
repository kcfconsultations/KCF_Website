import React, { useState } from "react";
import { X, ArrowLeft, ArrowRight } from "lucide-react";
export default function SkillsTagField({ skills = [], onChange, disabled }) {
  const [inputVal, setInputVal] = useState("");

  const addSkill = (val) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (!skills.includes(trimmed)) {
      onChange([...skills, trimmed]);
    }
    setInputVal("");
  };

  const removeSkill = (index) => {
    onChange(skills.filter((_, i) => i !== index));
  };

  const moveSkill = (from, to) => {
    if (to < 0 || to >= skills.length) return;
    const next = [...skills];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addSkill(inputVal);
    } else if (e.key === "Backspace" && !inputVal && skills.length > 0) {
      removeSkill(skills.length - 1);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-[var(--member-ink)] font-mono">
          Skills & Competencies ({skills.length})
        </label>
        <span className="text-[11px] text-[var(--member-muted)] font-mono">
          Hover to reorder or remove · Press Enter to add
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 p-3 bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-xl min-h-[52px]">
        {skills.map((skill, idx) => (
          <div
            key={`${skill}-${idx}`}
            className="group relative inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[var(--member-surface)] border border-[var(--member-line-strong)] text-xs text-[var(--member-ink)] transition-all hover:border-[var(--member-accent-border)] hover:bg-[var(--member-tint)] hover:shadow-xs"
          >
            {/* Move left on hover */}
            {!disabled && idx > 0 && (
              <button
                type="button"
                onClick={() => moveSkill(idx, idx - 1)}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-[var(--member-muted)] hover:text-[var(--member-ink)] p-0.5 rounded"
                title="Move left"
              >
                <ArrowLeft className="w-3 h-3" />
              </button>
            )}

            <span className="font-medium select-text">{skill}</span>

            {/* Move right on hover */}
            {!disabled && idx < skills.length - 1 && (
              <button
                type="button"
                onClick={() => moveSkill(idx, idx + 1)}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-[var(--member-muted)] hover:text-[var(--member-ink)] p-0.5 rounded"
                title="Move right"
              >
                <ArrowRight className="w-3 h-3" />
              </button>
            )}

            {/* Remove cross on hover */}
            {!disabled && (
              <button
                type="button"
                onClick={() => removeSkill(idx)}
                className="opacity-40 group-hover:opacity-100 text-[var(--member-muted)] hover:text-[var(--member-accent)] transition-all ml-0.5 p-0.5 rounded"
                title="Remove skill"
                aria-label={`Remove ${skill}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}

        {!disabled && (
          <div className="inline-flex items-center gap-1">
            <input
              type="text"
              placeholder="+ Add skill (press Enter)..."
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={handleKeyDown}
              className="h-7 text-xs bg-transparent border-0 focus:outline-none focus:ring-0 text-[var(--member-ink)] placeholder-[var(--member-subtle)] min-w-[170px]"
            />
            {inputVal.trim() && (
              <button
                type="button"
                onClick={() => addSkill(inputVal)}
                className="text-xs bg-[var(--member-tint)] text-[var(--member-accent)] hover:bg-[var(--member-tint-strong)] px-2 py-0.5 rounded border border-[var(--member-accent-border)] font-medium transition-colors"
              >
                Add
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
