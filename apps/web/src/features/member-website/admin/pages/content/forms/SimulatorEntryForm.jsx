import React from "react";
import { FlaskConical, Plus, Trash2, Layers } from "lucide-react";

export default function SimulatorEntryForm({
  entry,
  locked = false,
  changed = false,
  onChange,
  onAction,
}) {
  const payload = entry.payload || {};
  const steps = Array.isArray(payload.steps) ? payload.steps : [];

  const updateField = (field, val) => {
    onChange({
      ...entry,
      payload: { ...payload, [field]: val },
    });
  };

  const handleClientChange = (client) => {
    const nextPayload = { ...payload, client };
    let nextSlug = entry.slug;
    if (!entry.id) {
      nextSlug = client
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
    }
    onChange({
      ...entry,
      slug: nextSlug,
      payload: { ...nextPayload, id: nextSlug },
    });
  };

  // Step operations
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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (locked || !changed) return;
    onAction("save");
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pt-1">
      {/* 1. Simulation Setup & Metadata */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-[var(--member-accent)]" />
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              Interactive Case Simulator Setup
            </h4>
          </div>
          <span className="text-[11px] font-mono text-[var(--member-muted)]">
            Quantitative practice simulator case
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Client / Enterprise Name
            </span>
            <input
              type="text"
              placeholder="e.g. VoltDrive EV Charging"
              value={payload.client || ""}
              disabled={locked}
              onChange={(e) => handleClientChange(e.target.value)}
              className="w-full text-xs font-semibold bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Industry Domain
            </span>
            <input
              type="text"
              placeholder="e.g. CleanTech / Energy Infrastructure"
              value={payload.industry || ""}
              disabled={locked}
              onChange={(e) => updateField("industry", e.target.value)}
              className="w-full text-xs bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Case Difficulty Tier
            </span>
            <input
              type="text"
              placeholder="e.g. Senior Consultant Level, Associate Consultant"
              value={payload.difficulty || ""}
              disabled={locked}
              onChange={(e) => updateField("difficulty", e.target.value)}
              className="w-full text-xs bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Identifier Slug
            </span>
            <input
              type="text"
              placeholder="e.g. voltdrive"
              value={entry.slug || ""}
              disabled={locked}
              onChange={(e) => onChange({ ...entry, slug: e.target.value })}
              className="w-full text-xs font-mono bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <label className="md:col-span-2 space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Problem Statement & Executive Context
            </span>
            <textarea
              rows={4}
              placeholder="Describe the business scenario, financial situation, operating headwinds, and the mandate given to the candidate..."
              value={payload.problem || ""}
              disabled={locked}
              onChange={(e) => updateField("problem", e.target.value)}
              className="w-full text-xs bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg p-3 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none resize-y"
            />
          </label>
        </div>
      </div>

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
                    <div
                      key={oIdx}
                      className="p-3 rounded-md border border-[var(--member-line)] bg-[var(--member-surface)] space-y-2.5"
                    >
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
                            onChange={(e) =>
                              updateOption(sIdx, oIdx, "text", e.target.value)
                            }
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
                              onChange={(e) =>
                                updateOption(
                                  sIdx,
                                  oIdx,
                                  "correct",
                                  e.target.checked,
                                )
                              }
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
                            onClick={() => removeOption(sIdx, oIdx)}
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
                          onChange={(e) =>
                            updateOption(sIdx, oIdx, "feedback", e.target.value)
                          }
                          className="w-full text-xs bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-md px-2.5 py-1.5 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
                        />
                      </label>
                    </div>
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

      {/* 3. Display Order & Status */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
            Visibility & Order
          </h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Display Sequence
            </span>
            <input
              type="number"
              placeholder="0"
              value={entry.order ?? 0}
              disabled={locked}
              onChange={(e) =>
                onChange({ ...entry, order: Number(e.target.value) || 0 })
              }
              className="w-full text-xs font-mono bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <div className="pt-2 sm:pt-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <label
                className="relative inline-flex items-center cursor-pointer"
                aria-label="Active in Simulator"
              >
                <input
                  type="checkbox"
                  checked={Boolean(entry.enabled ?? true)}
                  disabled={locked}
                  onChange={(e) =>
                    onChange({ ...entry, enabled: e.target.checked })
                  }
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-[var(--member-line-strong)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[var(--member-accent)]" />
              </label>
              <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
                Active in Simulator
              </span>
            </div>
            <span
              className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                (entry.enabled ?? true)
                  ? "bg-[var(--member-tint)] text-[var(--member-accent)] border-[var(--member-accent-border)]"
                  : "bg-[var(--member-surface-elevated)] text-[var(--member-muted)] border-[var(--member-line)]"
              }`}
            >
              {(entry.enabled ?? true) ? "READY FOR SIMULATION" : "HIDDEN"}
            </span>
          </div>
        </div>
      </div>

      {/* Save Draft Action Button */}
      <div className="flex justify-end pt-2">
        <button
          className="admin-primary inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-lg text-white bg-[var(--member-accent)] hover:opacity-90 disabled:opacity-40 transition-opacity"
          type="submit"
          disabled={locked || !changed}
        >
          Save draft
        </button>
      </div>
    </form>
  );
}
