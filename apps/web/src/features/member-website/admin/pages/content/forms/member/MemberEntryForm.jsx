import SkillsTagField from "./SkillsTagField.jsx";
import CompactOneLinerList from "./CompactOneLinerList.jsx";
import React from "react";
import { Lock } from "lucide-react";
import InlineMediaUpload from "../../../../../components/InlineMediaUpload.jsx";
import { computeMemberSlug } from "./member-model.js";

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
        onAction(
          e.nativeEvent.submitter?.value === "invite" ? "invite" : "save",
        );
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
                disabled={locked}
                aspectRatio="3 / 4"
                previewDescription="Uploaded member portrait"
                successMessage="Portrait attached to member profile."
                onChange={(url) => updatePayload({ photo: url })}
              />
            </div>

            {/* Form Fields (8 cols in 2-col subgrid) */}
            <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[var(--member-ink)]">
                  Full Name *
                </span>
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
                <span className="text-xs font-medium text-[var(--member-ink)]">
                  Role / Title *
                </span>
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
                  <span className="text-xs font-medium text-[var(--member-ink)]">
                    Member Type
                  </span>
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
                  <span className="text-xs font-medium text-[var(--member-ink)]">
                    Member Type
                  </span>
                  <select
                    value={payload.memberType || ""}
                    disabled={locked}
                    onChange={(e) =>
                      updatePayload({ memberType: e.target.value })
                    }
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
                  <span className="text-xs font-medium text-[var(--member-ink)]">
                    Practice Wing / Team
                  </span>
                  <div
                    className="flex items-center gap-2 h-8 px-2.5 rounded border border-[var(--member-line)] bg-[var(--member-surface-elevated)] text-xs text-[var(--member-muted)] font-mono cursor-default select-none shadow-xs"
                    style={{ cursor: "default" }}
                  >
                    <Lock className="w-3 h-3 opacity-60 shrink-0 text-[var(--member-muted)]" />
                    <span className="truncate">
                      Institutional Governance (No practice wing)
                    </span>
                  </div>
                </div>
              ) : (
                <label className="space-y-1.5 block">
                  <span className="text-xs font-medium text-[var(--member-ink)]">
                    Practice Wing / Team
                  </span>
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
                      .filter(
                        (t) =>
                          !["faculty-advisory", "executive-board"].includes(
                            t.slug,
                          ),
                      )
                      .map((t) => (
                        <option key={t.slug} value={t.slug}>
                          {t.payload?.name || t.slug}
                        </option>
                      ))}
                  </select>
                </label>
              )}

              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[var(--member-ink)]">
                  KIIT Email
                </span>
                <input
                  type="email"
                  placeholder="username@kiit.ac.in"
                  value={payload.kiitEmail || ""}
                  disabled={locked}
                  onChange={(e) =>
                    updatePayload({
                      kiitEmail: e.target.value.toLowerCase().trim(),
                    })
                  }
                  className="w-full h-8 text-xs bg-[var(--member-surface)] border border-[var(--member-line)] rounded px-3 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none placeholder-[var(--member-subtle)]"
                />
                {payload.kiitEmail &&
                  !payload.kiitEmail.endsWith("@kiit.ac.in") && (
                    <span className="text-[11px] text-[var(--member-warn-ink)] block mt-0.5">
                      Must end with @kiit.ac.in
                    </span>
                  )}
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1.5 block">
                  <span className="text-xs font-medium text-[var(--member-ink)]">
                    Joining Year
                  </span>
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
                  <span className="text-xs font-medium text-[var(--member-ink)]">
                    Leaving Year
                  </span>
                  <input
                    type="number"
                    min={1950}
                    max={2100}
                    placeholder="Present"
                    value={payload.leavingYear ?? ""}
                    disabled={locked}
                    onChange={(e) =>
                      updatePayload({
                        leavingYear: e.target.value
                          ? Number(e.target.value)
                          : null,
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
              <span className="text-xs font-medium text-[var(--member-ink)]">
                LinkedIn Profile URL
              </span>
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
              <span className="text-xs font-medium text-[var(--member-ink)]">
                GitHub Profile URL
              </span>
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
            <span className="text-xs text-[var(--member-muted)] font-mono">
              Display Order:
            </span>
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
      {actions || (
        <div className="flex items-center justify-end pt-2">
          <button
            className="admin-primary"
            type="submit"
            disabled={locked || !changed}
          >
            Save draft
          </button>
        </div>
      )}
    </form>
  );
}
