import React, { useState } from "react";
import { X, ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Plus, Lock } from "lucide-react";
import InlineMediaUpload from "./fields/InlineMediaUpload.jsx";
import { computeMemberSlug } from "./editor-model.js";

function SkillsTagField({ skills = [], onChange, disabled }) {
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

function CompactOneLinerList({
  label,
  items = [],
  placeholder = "",
  onChange,
  disabled,
}) {
  const updateItem = (index, value) => {
    const next = [...items];
    next[index] = value;
    onChange(next);
  };

  const removeItem = (index) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const moveItem = (from, to) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  const addItem = () => {
    onChange([...items, ""]);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-[var(--member-ink)] font-mono">
          {label} ({items.length})
        </label>
        <span className="text-[11px] text-[var(--member-muted)] font-mono">1 line per item</span>
      </div>

      <div className="space-y-1.5">
        {items.map((item, idx) => (
          <div
            key={idx}
            className="flex items-center gap-1.5 p-1 rounded-lg bg-[var(--member-surface-elevated)] border border-[var(--member-line)] hover:border-[var(--member-line-strong)] transition-colors"
          >
            {/* Move up / down buttons */}
            <div className="flex items-center gap-0.5 shrink-0 px-1">
              <button
                type="button"
                disabled={disabled || idx === 0}
                onClick={() => moveItem(idx, idx - 1)}
                className="w-5 h-5 flex items-center justify-center text-[var(--member-muted)] hover:text-[var(--member-ink)] disabled:opacity-20 disabled:hover:text-[var(--member-muted)] rounded text-xs transition-colors"
                title="Move up"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={disabled || idx === items.length - 1}
                onClick={() => moveItem(idx, idx + 1)}
                className="w-5 h-5 flex items-center justify-center text-[var(--member-muted)] hover:text-[var(--member-ink)] disabled:opacity-20 disabled:hover:text-[var(--member-muted)] rounded text-xs transition-colors"
                title="Move down"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>

            {/* Compact single-line input */}
            <input
              type="text"
              value={item}
              disabled={disabled}
              placeholder={placeholder}
              onChange={(e) => updateItem(idx, e.target.value)}
              className="flex-1 h-7 text-xs bg-transparent border-0 rounded px-2 text-[var(--member-ink)] focus:outline-none placeholder-[var(--member-subtle)]"
            />

            {/* Remove button */}
            <button
              type="button"
              disabled={disabled}
              onClick={() => removeItem(idx)}
              className="w-7 h-7 flex items-center justify-center text-[var(--member-muted)] hover:text-[var(--member-danger-ink)] hover:bg-[var(--member-danger-bg)] rounded transition-colors shrink-0"
              title="Remove item"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {!disabled && (
          <button
            type="button"
            onClick={addItem}
            className="text-xs text-[var(--member-accent)] hover:text-[var(--member-link-hover)] font-medium py-1 px-2.5 rounded hover:bg-[var(--member-tint)] inline-flex items-center gap-1 transition-colors border border-dashed border-[var(--member-line-strong)] hover:border-[var(--member-accent-border)]"
          >
            <Plus className="w-3 h-3" />
            <span>Add {label.toLowerCase().replace(/s$/, "")}</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default function MemberEntryForm({
  entry,
  teams = [],
  existingSlugs = new Set(),
  locked = false,
  changed = false,
  onChange,
  onAction,
  actions,
}) {
  const payload = entry.payload || {};

  const updatePayload = (fields) => {
    const nextPayload = { ...payload, ...fields };
    let nextSlug = entry.slug;

    if (!entry.id) {
      const nextName = fields.name !== undefined ? fields.name : payload.name;
      const nextYear =
        fields.joiningYear !== undefined
          ? fields.joiningYear
          : payload.joiningYear;
      if (
        nextName !== payload.name ||
        nextYear !== payload.joiningYear ||
        !entry.slug
      ) {
        nextSlug = computeMemberSlug(
          nextName,
          nextYear,
          existingSlugs,
          entry.slug,
        );
      }
    }

    onChange({
      ...entry,
      slug: nextSlug,
      payload: nextPayload,
    });
  };

  const updateEntry = (fields) => {
    onChange({
      ...entry,
      ...fields,
    });
  };

  const currentTeamSlug =
    Array.isArray(payload.teamSlugs) && payload.teamSlugs[0]
      ? payload.teamSlugs[0]
      : "";

  const linkArray = Array.isArray(payload.links) ? payload.links : [];
  const linkedinUrl =
    linkArray.find((l) => l.label?.toLowerCase() === "linkedin")?.url || "";
  const githubUrl =
    linkArray.find((l) => l.label?.toLowerCase() === "github")?.url || "";

  const updateSocialLinks = (nextLinkedin, nextGithub) => {
    const results = [];
    if (nextLinkedin?.trim()) {
      results.push({ label: "LinkedIn", url: nextLinkedin.trim() });
    }
    if (nextGithub?.trim()) {
      results.push({ label: "GitHub", url: nextGithub.trim() });
    }
    updatePayload({ links: results });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (locked || !changed) return;
        onAction(e.nativeEvent.submitter?.value === "invite" ? "invite" : "save");
      }}
      className="space-y-6 pt-1"
    >
      <fieldset disabled={locked} className="contents">
      {/* 1. Identity & Core Assignment Card */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5">
          <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
            Profile Identity & Mandate
          </h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Avatar / Photo Uploader (4 cols) */}
          <div className="md:col-span-4">
            <InlineMediaUpload
              value={payload.photo || ""}
              label="Member Portrait"
              onChange={(url) => updatePayload({ photo: url })}
            />
          </div>

          {/* Form Fields (8 cols in 2-col subgrid) */}
          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[var(--member-ink)]">Full Name *</span>
              <input
                type="text"
                required
                aria-label="name"
                value={payload.name || ""}
                placeholder="e.g. Ananya Sharma"
                disabled={locked}
                onChange={(e) => updatePayload({ name: e.target.value })}
                className="w-full h-8 text-xs bg-[var(--member-surface)] border border-[var(--member-line)] rounded px-3 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none placeholder-[var(--member-subtle)]"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[var(--member-ink)]">Role / Title *</span>
              <input
                type="text"
                required
                aria-label="role"
                value={payload.role || ""}
                placeholder="e.g. President, Team Lead, Analyst"
                disabled={locked}
                onChange={(e) => updatePayload({ role: e.target.value })}
                className="w-full h-8 text-xs bg-[var(--member-surface)] border border-[var(--member-line)] rounded px-3 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none placeholder-[var(--member-subtle)]"
              />
            </label>

            {payload.memberType === "fic" ? (
              <div className="space-y-1.5 block">
                <span className="text-xs font-medium text-[var(--member-ink)]">Member Type</span>
                <div
                  className="flex items-center gap-2 h-8 px-2.5 rounded border border-amber-500/30 bg-amber-500/10 text-xs font-mono font-semibold text-amber-500 cursor-default select-none shadow-xs"
                  style={{ cursor: "default" }}
                >
                  <span className="flex items-center gap-1.5 shrink-0">
                    <Lock className="w-3 h-3 opacity-70" />
                    <span>FIC</span>
                  </span>
                  <span className="text-[10px] text-[var(--member-muted)] font-normal ml-auto whitespace-nowrap">
                    Fixed dedicated seat
                  </span>
                </div>
              </div>
            ) : (
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[var(--member-ink)]">Member Type</span>
                <select
                  value={payload.memberType || ""}
                  disabled={locked}
                  onChange={(e) => updatePayload({ memberType: e.target.value })}
                  className="w-full h-8 text-xs bg-[var(--member-surface)] border border-[var(--member-line)] rounded px-3 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
                >
                  <option value="">Not specified</option>
                  <option value="leadership">Leadership</option>
                  <option value="senior-executive">Senior Executive</option>
                  <option value="executive">Executive</option>
                  <option value="alumni">Alumni</option>
                </select>
              </label>
            )}

            {payload.memberType === "fic" ? (
              <div className="space-y-1.5 block">
                <span className="text-xs font-medium text-[var(--member-ink)]">Practice Wing / Team</span>
                <div
                  className="flex items-center gap-2 h-8 px-2.5 rounded border border-[var(--member-line)] bg-[var(--member-surface-elevated)] text-xs text-[var(--member-muted)] font-mono cursor-default select-none shadow-xs"
                  style={{ cursor: "default" }}
                >
                  <Lock className="w-3 h-3 opacity-60 shrink-0 text-[var(--member-muted)]" />
                  <span className="truncate">Institutional Governance (No practice wing)</span>
                </div>
              </div>
            ) : (
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[var(--member-ink)]">Practice Wing / Team</span>
                <select
                  value={currentTeamSlug}
                  disabled={locked}
                  onChange={(e) =>
                    updatePayload({
                      teamSlugs: e.target.value ? [e.target.value] : [],
                    })
                  }
                  className="w-full h-8 text-xs bg-[var(--member-surface)] border border-[var(--member-line)] rounded px-3 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
                >
                  <option value="">No team assigned</option>
                  {teams
                    .filter((t) => !["faculty-advisory", "executive-board"].includes(t.slug))
                    .map((t) => (
                      <option key={t.slug} value={t.slug}>
                        {t.payload?.name || t.slug}
                      </option>
                    ))}
                </select>
              </label>
            )}

            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[var(--member-ink)]">KIIT Email</span>
              <input
                type="email"
                placeholder="username@kiit.ac.in"
                value={payload.kiitEmail || ""}
                disabled={locked}
                onChange={(e) =>
                  updatePayload({ kiitEmail: e.target.value.toLowerCase().trim() })
                }
                className="w-full h-8 text-xs bg-[var(--member-surface)] border border-[var(--member-line)] rounded px-3 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none placeholder-[var(--member-subtle)]"
              />
              {payload.kiitEmail && !payload.kiitEmail.endsWith("@kiit.ac.in") && (
                <span className="text-[11px] text-[var(--member-warn-ink)] block mt-0.5">
                  Must end with @kiit.ac.in
                </span>
              )}
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[var(--member-ink)]">Joining Year</span>
                <input
                  type="number"
                  min={1950}
                  max={2100}
                  value={payload.joiningYear ?? new Date().getFullYear()}
                  disabled={locked}
                  onChange={(e) =>
                    updatePayload({
                      joiningYear: e.target.value
                        ? Number(e.target.value)
                        : new Date().getFullYear(),
                    })
                  }
                  className="w-full h-8 text-xs bg-[var(--member-surface)] border border-[var(--member-line)] rounded px-2.5 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
                />
              </label>
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[var(--member-ink)]">Leaving Year</span>
                <input
                  type="number"
                  min={1950}
                  max={2100}
                  placeholder="Present"
                  value={payload.leavingYear ?? ""}
                  disabled={locked}
                  onChange={(e) =>
                    updatePayload({
                      leavingYear: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full h-8 text-xs bg-[var(--member-surface)] border border-[var(--member-line)] rounded px-2.5 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Biography Card */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-2.5 shadow-xs">
        <label
          htmlFor="member-biography-input"
          className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold block"
        >
          Biography & Background
        </label>
        <textarea
          id="member-biography-input"
          rows={3}
          value={payload.biography || ""}
          disabled={locked}
          placeholder="Brief professional profile, academic background, areas of consulting expertise..."
          onChange={(e) => updatePayload({ biography: e.target.value })}
          className="w-full text-xs bg-[var(--member-surface)] border border-[var(--member-line)] rounded-lg p-3 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none leading-relaxed placeholder-[var(--member-subtle)]"
        />
      </div>

      {/* 3. Skills Tag Cloud */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] shadow-xs">
        <SkillsTagField
          skills={payload.skills || []}
          disabled={locked}
          onChange={(skills) => updatePayload({ skills })}
        />
      </div>

      {/* 4. Experience & Credentials Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] shadow-xs">
          <CompactOneLinerList
            label="Project Credits"
            items={payload.projectCredits || []}
            placeholder="e.g. FMCG Supply Chain Optimization"
            disabled={locked}
            onChange={(projectCredits) => updatePayload({ projectCredits })}
          />
        </div>
        <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] shadow-xs">
          <CompactOneLinerList
            label="Placements & Outcomes"
            items={payload.placements || []}
            placeholder="e.g. McKinsey & Co. — Summer Analyst"
            disabled={locked}
            onChange={(placements) => updatePayload({ placements })}
          />
        </div>
      </div>

      {/* 5. Social Profiles Card */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-3.5 shadow-xs">
        <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
          Social Profiles (LinkedIn & GitHub)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-[var(--member-ink)]">LinkedIn Profile URL</span>
            <input
              type="url"
              placeholder="https://linkedin.com/in/username"
              value={linkedinUrl}
              disabled={locked}
              onChange={(e) => updateSocialLinks(e.target.value, githubUrl)}
              className="w-full h-8 text-xs bg-[var(--member-surface)] border border-[var(--member-line)] rounded px-3 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none placeholder-[var(--member-subtle)]"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-[var(--member-ink)]">GitHub Profile URL</span>
            <input
              type="url"
              placeholder="https://github.com/username"
              value={githubUrl}
              disabled={locked}
              onChange={(e) => updateSocialLinks(linkedinUrl, e.target.value)}
              className="w-full h-8 text-xs bg-[var(--member-surface)] border border-[var(--member-line)] rounded px-3 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none placeholder-[var(--member-subtle)]"
            />
          </label>
        </div>
      </div>

      {/* 6. Governance & Ordering */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <label className="flex items-center gap-2 cursor-pointer">
          <span className="text-xs text-[var(--member-muted)] font-mono">Display Order:</span>
          <input
            type="number"
            min={0}
            value={entry.order}
            disabled={locked}
            onChange={(e) => updateEntry({ order: Number(e.target.value) })}
            className="w-16 h-7 text-xs text-center bg-[var(--member-surface)] border border-[var(--member-line)] rounded text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
          />
        </label>
      </div>

      </fieldset>
      {/* Actions */}
      {actions || <div className="flex items-center justify-end pt-2">
        <button
          className="admin-primary"
          type="submit"
          disabled={locked || !changed}
        >
          Save draft
        </button>
      </div>}
    </form>
  );
}
