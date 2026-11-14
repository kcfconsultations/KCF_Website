import React from "react";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
export default function CaseImpactField({ impact, locked, updateField }) {
  const addImpactBullet = () => {
    updateField("impact", [...impact, ""]);
  };

  const updateImpactBullet = (index, text) => {
    const next = impact.map((item, i) => (i === index ? text : item));
    updateField("impact", next);
  };

  const removeImpactBullet = (index) => {
    updateField(
      "impact",
      impact.filter((_, i) => i !== index),
    );
  };

  return (
    <>
      {/* 3. Measured Impact & Deliverables */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[var(--member-accent)]" />
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              Measured Outcomes & Deliverables
            </h4>
          </div>
          <span className="text-[11px] font-mono text-[var(--member-muted)]">
            Bullet points featured on the case study page
          </span>
        </div>

        {impact.length === 0 ? (
          <div className="py-6 text-center border border-dashed border-[var(--member-line)] rounded-lg space-y-2">
            <p className="text-xs font-mono text-[var(--member-muted)]">
              No impact bullet points added yet.
            </p>
            <button
              type="button"
              disabled={locked}
              onClick={addImpactBullet}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-md bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)] hover:border-[var(--member-accent)] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Impact Point
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {impact.map((point, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="text-xs font-mono text-[var(--member-muted)] w-5 text-right shrink-0">
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  placeholder="e.g. Shifted 40% of customer base to annual committed contracts"
                  aria-label={`Impact outcome ${idx + 1}`}
                  value={point || ""}
                  disabled={locked}
                  onChange={(e) => updateImpactBullet(idx, e.target.value)}
                  className="flex-1 text-xs bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => removeImpactBullet(idx)}
                  className="p-1.5 rounded text-[var(--member-muted)] hover:text-red-500 hover:bg-[var(--member-surface-elevated)] transition-colors disabled:opacity-40"
                  title="Remove point"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="pt-2 border-t border-[var(--member-line)] flex justify-end">
          <button
            type="button"
            disabled={locked}
            onClick={addImpactBullet}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-lg bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)] hover:border-[var(--member-accent)] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Impact Point
          </button>
        </div>
      </div>
    </>
  );
}
