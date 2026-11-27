import CaseTagsField from "./CaseTagsField.jsx";
import CaseImpactField from "./CaseImpactField.jsx";
import React from "react";
import { Briefcase, TrendingUp } from "lucide-react";

export default function CaseEntryForm({
  entry,
  locked = false,
  changed = false,
  onChange,
  onAction,
}) {
  const payload = entry.payload || {};
  const tags = Array.isArray(payload.tags) ? payload.tags : [];
  const impact = Array.isArray(payload.impact) ? payload.impact : [];

  const updateField = (field, val) => {
    onChange({
      ...entry,
      payload: { ...payload, [field]: val },
    });
  };

  const handleTitleChange = (title) => {
    const nextPayload = { ...payload, title };
    let nextSlug = entry.slug;
    if (!entry.id) {
      nextSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
    }
    onChange({
      ...entry,
      slug: nextSlug,
      payload: nextPayload,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (locked || !changed) return;
    onAction("save");
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pt-1">
      {/* 1. Engagement Overview & Client Profile */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[var(--member-accent)]" />
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              Consulting Engagement Overview
            </h4>
          </div>
          <span className="text-[11px] font-mono text-[var(--member-muted)]">
            Published case study card & full narrative
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="md:col-span-2 space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Case Study Title
            </span>
            <input
              type="text"
              placeholder="e.g. Enterprise SaaS Pricing & Market Expansion"
              value={payload.title || ""}
              disabled={locked}
              onChange={(e) => handleTitleChange(e.target.value)}
              className="w-full text-xs font-semibold bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Client Name / Organization
            </span>
            <input
              type="text"
              placeholder="e.g. Series B AI Data Platform"
              value={payload.client || ""}
              disabled={locked}
              onChange={(e) => updateField("client", e.target.value)}
              className="w-full text-xs bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Industry Vertical
            </span>
            <input
              type="text"
              placeholder="e.g. Enterprise Software / AI, CleanTech, Healthcare"
              value={payload.industry || ""}
              disabled={locked}
              onChange={(e) => updateField("industry", e.target.value)}
              className="w-full text-xs bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <label className="md:col-span-2 space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Headline Impact Metric / Key Result
            </span>
            <div className="relative">
              <input
                type="text"
                placeholder="e.g. +38% Net Revenue Retention or $45K ACV Increase"
                value={payload.metric || ""}
                disabled={locked}
                onChange={(e) => updateField("metric", e.target.value)}
                className="w-full text-xs font-mono font-bold bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg pl-8 pr-3 py-2 text-[var(--member-accent)] focus:border-[var(--member-accent)] focus:outline-none"
              />
              <TrendingUp className="w-3.5 h-3.5 text-[var(--member-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </label>

          <label className="md:col-span-2 space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Executive Overview & Strategic Challenge
            </span>
            <textarea
              rows={4}
              placeholder="Detailed description of the strategic challenge, diagnostic approach, and overarching solution delivered..."
              value={payload.overview || ""}
              disabled={locked}
              onChange={(e) => updateField("overview", e.target.value)}
              className="w-full text-xs bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg p-3 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none resize-y"
            />
          </label>
        </div>
      </div>

      <CaseTagsField tags={tags} locked={locked} updateField={updateField} />
      <CaseImpactField
        impact={impact}
        locked={locked}
        updateField={updateField}
      />
      {/* 4. Display Order & Status */}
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
                aria-label="Active in Portfolio"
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
                Active in Portfolio
              </span>
            </div>
            <span
              className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                (entry.enabled ?? true)
                  ? "bg-[var(--member-tint)] text-[var(--member-accent)] border-[var(--member-accent-border)]"
                  : "bg-[var(--member-surface-elevated)] text-[var(--member-muted)] border-[var(--member-line)]"
              }`}
            >
              {(entry.enabled ?? true) ? "VISIBLE IN CASE STUDIES" : "HIDDEN"}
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
