import React from "react";
import { BookmarkPlus, Plus, Trash2 } from "lucide-react";
import { EVENT_FIELD_LIMITS } from "@kcf/contracts";

export default function ProctorRubricForm({
  proctorName,
  onProctorNameChange,
  liveTotal,
  liveMax,
  templates,
  templateName,
  onTemplateNameChange,
  onSaveTemplate,
  onApplyTemplate,
  onDeleteTemplate,
  criteria,
  onAddCriterion,
  onUpdateCriterion,
  onRemoveCriterion,
  overallComment,
  onOverallCommentChange,
  canSubmit = true,
  submitting,
  onSubmit,
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="space-y-5 rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div className="min-w-[200px] flex-1">
          <label
            htmlFor="proctor-by-name"
            className="mb-1 block text-xs font-medium text-[var(--ev-dash-muted)]"
          >
            Proctored by *
          </label>
          <input
            id="proctor-by-name"
            type="text"
            required
            minLength={EVENT_FIELD_LIMITS.proctorNameMin}
            maxLength={EVENT_FIELD_LIMITS.proctorNameMax}
            placeholder="Enter proctor name"
            value={proctorName}
            onChange={(e) => onProctorNameChange(e.target.value)}
            className="ev-field-input"
          />
        </div>

        {/* Live Marks Total */}
        <div className="rounded-2xl border border-red-500/35 bg-red-600/15 px-5 py-3 text-right">
          <p className="ev-mono text-[11px] text-[#f87171] uppercase">
            Live Marks Total
          </p>
          <p className="ev-heading-font text-2xl font-semibold text-[var(--ev-dash-ink)]">
            {liveTotal}{" "}
            <span className="text-base text-[var(--ev-dash-muted)]">
              / {liveMax}
            </span>
          </p>
        </div>
      </div>

      {/* Criteria Templates Bar */}
      <div className="space-y-2 rounded-xl border border-white/[0.07] bg-[var(--ev-dash-well)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#cbd5e1]">
            Criteria Templates (saved on this device)
          </span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              aria-label="Template name"
              maxLength={60}
              value={templateName}
              onChange={(e) => onTemplateNameChange(e.target.value)}
              placeholder="Template name (e.g. Tech Rubric)"
              className="ev-field-input w-48 py-1 text-xs"
            />
            <button
              type="button"
              onClick={onSaveTemplate}
              className="ev-btn-glass inline-flex cursor-pointer items-center gap-1 rounded-md px-3 py-1.5 text-xs"
            >
              <BookmarkPlus
                className="h-3.5 w-3.5 text-[#f87171]"
                aria-hidden="true"
              />
              <span>Save</span>
            </button>
          </div>
        </div>
        {templates.length > 0 ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {templates.map((tpl) => (
              <span
                key={tpl.name}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#18181c] px-3 py-1 text-xs text-[#cbd5e1]"
              >
                <button
                  type="button"
                  onClick={() => onApplyTemplate(tpl)}
                  className="cursor-pointer hover:text-white"
                >
                  {tpl.name}
                </button>
                <button
                  type="button"
                  aria-label={`Delete template ${tpl.name}`}
                  onClick={() => onDeleteTemplate(tpl.name)}
                  className="cursor-pointer text-[#71717a] hover:text-[#f87171]"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {/* Criteria Rows Table (keyed by stable client ID) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--ev-dash-muted)]">
            Evaluation Criteria
          </span>
          <button
            type="button"
            onClick={onAddCriterion}
            disabled={criteria.length >= EVENT_FIELD_LIMITS.maxCriteria}
            className="ev-btn-glass inline-flex cursor-pointer items-center gap-1 rounded-md px-3 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add criterion</span>
          </button>
        </div>

        {criteria.map((row) => (
          <div
            key={row.clientId}
            className="grid grid-cols-1 gap-2.5 rounded-xl border border-white/[0.07] bg-[var(--ev-dash-well)] p-3 sm:grid-cols-12"
          >
            <input
              type="text"
              placeholder="Criterion name"
              maxLength={EVENT_FIELD_LIMITS.criterionNameMax}
              value={row.name}
              onChange={(e) =>
                onUpdateCriterion(row.clientId, "name", e.target.value)
              }
              className="ev-field-input text-sm sm:col-span-4"
            />
            <div className="flex items-center gap-1.5 sm:col-span-3">
              <input
                type="text"
                inputMode="numeric"
                maxLength={3}
                aria-label="Marks given"
                placeholder="0"
                value={row.marks === 0 ? "0" : String(row.marks ?? "")}
                onFocus={(e) => {
                  if (row.marks === 0) e.target.select();
                }}
                onChange={(e) =>
                  onUpdateCriterion(row.clientId, "marks", e.target.value)
                }
                onBlur={() => {
                  if (row.marks === "") {
                    onUpdateCriterion(row.clientId, "marks", 0);
                  }
                }}
                className="ev-field-input text-center text-sm"
              />
              <span className="text-xs text-[#71717a]">/</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={3}
                aria-label="Maximum marks"
                placeholder="10"
                value={String(row.maxMarks ?? "")}
                onFocus={(e) => e.target.select()}
                onChange={(e) =>
                  onUpdateCriterion(row.clientId, "maxMarks", e.target.value)
                }
                onBlur={() => {
                  if (row.maxMarks === "" || Number(row.maxMarks) < 1) {
                    onUpdateCriterion(row.clientId, "maxMarks", 10);
                  }
                }}
                className="ev-field-input text-center text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Comment (optional)"
              maxLength={EVENT_FIELD_LIMITS.criterionCommentMax}
              value={row.comment}
              onChange={(e) =>
                onUpdateCriterion(row.clientId, "comment", e.target.value)
              }
              className="ev-field-input text-sm sm:col-span-4"
            />
            <div className="flex items-center justify-end sm:col-span-1">
              {criteria.length > 1 ? (
                <button
                  type="button"
                  aria-label="Remove criterion"
                  onClick={() => onRemoveCriterion(row.clientId)}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/10 text-[#94a3b8] hover:text-[#f87171]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      {/* Overall Comment */}
      <div>
        <label
          htmlFor="proctor-overall-comment"
          className="mb-1 block text-xs font-medium text-[var(--ev-dash-muted)]"
        >
          Overall Comment
        </label>
        <textarea
          id="proctor-overall-comment"
          rows={3}
          maxLength={EVENT_FIELD_LIMITS.overallCommentMax}
          value={overallComment}
          onChange={(e) => onOverallCommentChange(e.target.value)}
          placeholder="Key strengths, red flags, or recommendation for Leads..."
          className="ev-field-input resize-y"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={!canSubmit || submitting}
          className={
            canSubmit || submitting
              ? "ev-btn-primary cursor-pointer rounded-md px-6 py-2.5 text-sm disabled:opacity-60"
              : "cursor-not-allowed rounded-md border border-white/[0.1] bg-[#2A2A2A] px-6 py-2.5 text-sm font-medium text-[#777777]"
          }
        >
          {submitting ? "Submitting..." : "Submit Report to Leads"}
        </button>
      </div>
    </form>
  );
}
