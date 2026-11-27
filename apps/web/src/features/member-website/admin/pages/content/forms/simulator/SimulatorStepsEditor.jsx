import SimulatorOptionEditor from "./SimulatorOptionEditor.jsx";
import React from "react";
import { Layers, Plus, Trash2 } from "lucide-react";
export default function SimulatorStepsEditor({ steps, locked, updateField }) {
  const addStep = () => {
    const newStep = {
      question: `Step ${steps.length + 1}: Diagnostic Question`,
      options: [
        {
          text: "First strategic option",
          correct: true,
          feedback: "Analysis explanation for why this is sound.",
        },
        {
          text: "Second alternative option",
          correct: false,
          feedback: "Pitfalls of this approach.",
        },
      ],
    };
    updateField("steps", [...steps, newStep]);
  };

  const updateStepQuestion = (stepIdx, question) => {
    const next = steps.map((s, i) => (i === stepIdx ? { ...s, question } : s));
    updateField("steps", next);
  };

  const removeStep = (stepIdx) => {
    updateField(
      "steps",
      steps.filter((_, i) => i !== stepIdx),
    );
  };

  // Option operations within a step
  const addOption = (stepIdx) => {
    const next = steps.map((s, i) => {
      if (i !== stepIdx) return s;
      const opts = s.options || [];
      return {
        ...s,
        options: [
          ...opts,
          {
            text: "New decision option",
            correct: false,
            feedback: "Evaluation explanation...",
          },
        ],
      };
    });
    updateField("steps", next);
  };

  const updateOption = (stepIdx, optIdx, field, val) => {
    const next = steps.map((s, i) => {
      if (i !== stepIdx) return s;
      const opts = (s.options || []).map((o, j) =>
        j === optIdx ? { ...o, [field]: val } : o,
      );
      return { ...s, options: opts };
    });
    updateField("steps", next);
  };

  const removeOption = (stepIdx, optIdx) => {
    const next = steps.map((s, i) => {
      if (i !== stepIdx) return s;
      return {
        ...s,
        options: (s.options || []).filter((_, j) => j !== optIdx),
      };
    });
    updateField("steps", next);
  };

  return (
    <>
      {/* 2. Decision Steps & Option Trees */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--member-accent)]" />
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              Simulation Decision Hierarchy
            </h4>
          </div>
          <span className="text-[11px] font-mono text-[var(--member-muted)]">
            {steps.length} Decision {steps.length === 1 ? "Step" : "Steps"}
          </span>
        </div>

        {steps.length === 0 ? (
          <div className="py-6 text-center border border-dashed border-[var(--member-line)] rounded-lg space-y-2">
            <p className="text-xs font-mono text-[var(--member-muted)]">
              No decision steps configured for this simulator case.
            </p>
            <button
              type="button"
              disabled={locked}
              onClick={addStep}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-md bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)] hover:border-[var(--member-accent)] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Initial Step
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {steps.map((step, sIdx) => (
              <div
                key={sIdx}
                className="p-4 rounded-lg border border-[var(--member-line)] bg-[var(--member-surface-elevated)] space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <label className="flex-1 space-y-1 block">
                    <span className="text-[11px] font-mono font-bold text-[var(--member-ink)] uppercase tracking-wider">
                      Step {sIdx + 1} Prompt / Question
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. Step 1: How do you structure the initial root-cause diagnosis?"
                      value={step.question || ""}
                      disabled={locked}
                      onChange={(e) => updateStepQuestion(sIdx, e.target.value)}
                      className="w-full text-xs font-semibold bg-[var(--member-surface)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => removeStep(sIdx)}
                    className="p-1.5 rounded text-[var(--member-muted)] hover:text-red-500 hover:bg-[var(--member-surface)] transition-colors disabled:opacity-40 mt-5"
                    title="Remove step"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Options for this step */}
                <div className="space-y-3 pt-2">
                  <span className="text-[11px] font-mono text-[var(--member-muted)] uppercase tracking-wider block">
                    Branch Options & Feedback
                  </span>

                  {(step.options || []).map((opt, oIdx) => (
                    <SimulatorOptionEditor
                      key={oIdx}
                      opt={opt}
                      oIdx={oIdx}
                      locked={locked}
                      onChange={(field, value) =>
                        updateOption(sIdx, oIdx, field, value)
                      }
                      onRemove={() => removeOption(sIdx, oIdx)}
                    />
                  ))}

                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => addOption(sIdx)}
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--member-accent)] hover:underline"
                  >
                    <Plus className="w-3 h-3" /> Add Option to Step {sIdx + 1}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="pt-2 border-t border-[var(--member-line)] flex justify-end">
          <button
            type="button"
            disabled={locked}
            onClick={addStep}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-lg bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)] hover:border-[var(--member-accent)] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Decision Step
          </button>
        </div>
      </div>
    </>
  );
}
