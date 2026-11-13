import React, { useState } from "react";
import { Briefcase, TrendingUp, Tags, CheckCircle2, Plus, X, Trash2 } from "lucide-react";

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

  const [newTag, setNewTag] = useState("");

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

  const addTag = () => {
    const trimmed = newTag.trim();
    if (!trimmed || tags.includes(trimmed)) return;
    updateField("tags", [...tags, trimmed]);
    setNewTag("");
  };

  const removeTag = (t) => {
    updateField(
      "tags",
      tags.filter((tag) => tag !== t),
    );
  };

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

      {/* 2. Focus Tags & Practice Disciplines */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tags className="w-4 h-4 text-[var(--member-accent)]" />
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              Functional Tags & Strategic Domains
            </h4>
          </div>
          <span className="text-[11px] font-mono text-[var(--member-muted)]">
            {tags.length} {tags.length === 1 ? "Tag" : "Tags"}
          </span>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 min-h-[42px] p-2.5 rounded-lg border border-[var(--member-line)] bg-[var(--member-surface-elevated)] items-center">
            {tags.length === 0 ? (
              <span className="text-xs font-mono text-[var(--member-muted)] px-1">
                No tags added yet.
              </span>
            ) : (
              tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--member-surface)] border border-[var(--member-line)] text-xs font-mono font-medium text-[var(--member-ink)] shadow-2xs group"
                >
                  {tag}
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => removeTag(tag)}
                    className="text-[var(--member-muted)] group-hover:text-red-500 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))
            )}
          </div>

          <div className="flex items-center gap-2 max-w-sm">
            <input
              type="text"
              placeholder="e.g. Pricing Architecture, GTM Strategy"
              aria-label="Add focus tag"
              value={newTag}
              disabled={locked}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTag();
                }
              }}
              className="text-xs bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none flex-1"
            />
            <button
              type="button"
              disabled={locked || !newTag.trim()}
              onClick={addTag}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-mono font-medium rounded-lg bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)] hover:border-[var(--member-accent)] disabled:opacity-40 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Tag
            </button>
          </div>
        </div>
      </div>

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
