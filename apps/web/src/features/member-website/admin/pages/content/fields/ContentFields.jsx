import React from "react";
import { readable } from "../../../lib/format.js";
import ArrayContentField from "./ArrayContentField.jsx";
import ScalarContentField from "./ScalarContentField.jsx";
import InlineMediaUpload from "../../../../components/InlineMediaUpload.jsx";

export default function ContentFields({
  value,
  onChange,
  label = "Content",
  path = "",
  media = [],
  teams = [],
}) {
  if (label === "cohort") {
    return null;
  }

  if (label === "teamSlugs") {
    const currentSlug = Array.isArray(value) && value[0] ? value[0] : "";
    return (
      <label>
        Team
        <select
          aria-label="Team"
          value={currentSlug}
          onChange={(e) => onChange(e.target.value ? [e.target.value] : [])}
        >
          <option value="">No team assigned / Executive</option>
          {teams.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.payload?.name || t.slug}
            </option>
          ))}
        </select>
      </label>
    );
  }

  if (label === "photo") {
    return (
      <InlineMediaUpload
        value={value || ""}
        onChange={onChange}
        label={readable(label)}
      />
    );
  }

  if (label === "links" && path === "links") {
    const linkArray = Array.isArray(value) ? value : [];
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
      onChange(results);
    };

    return (
      <fieldset className="admin-field-object">
        <legend>Social Profiles (LinkedIn & GitHub only)</legend>
        <label>
          LinkedIn Profile URL
          <input
            type="url"
            placeholder="https://linkedin.com/in/username"
            value={linkedinUrl}
            onChange={(e) => updateSocialLinks(e.target.value, githubUrl)}
          />
        </label>
        <label>
          GitHub Profile URL
          <input
            type="url"
            placeholder="https://github.com/username"
            value={githubUrl}
            onChange={(e) => updateSocialLinks(linkedinUrl, e.target.value)}
          />
        </label>
      </fieldset>
    );
  }

  if (label === "kiitEmail") {
    const isInvalid = value && !value.toLowerCase().endsWith("@kiit.ac.in");
    return (
      <label>
        KIIT Email
        <input
          type="email"
          placeholder="username@kiit.ac.in"
          value={value || ""}
          onChange={(e) => onChange(e.target.value.toLowerCase().trim())}
        />
        {isInvalid && (
          <span className="text-xs text-[var(--member-warn-ink)] mt-1 block">
            Email must end with @kiit.ac.in
          </span>
        )}
      </label>
    );
  }

  if (label === "joiningYear") {
    return (
      <label>
        Joining Year
        <input
          type="number"
          min={1950}
          max={2100}
          value={value ?? new Date().getFullYear()}
          onChange={(e) =>
            onChange(
              e.target.value
                ? Number(e.target.value)
                : new Date().getFullYear(),
            )
          }
        />
      </label>
    );
  }

  if (label === "leavingYear") {
    return (
      <label>
        Leaving Year{" "}
        <small className="text-[var(--member-muted)]">
          (Leave empty if active)
        </small>
        <input
          type="number"
          min={1950}
          max={2100}
          placeholder="Present"
          value={value ?? ""}
          onChange={(e) =>
            onChange(e.target.value ? Number(e.target.value) : null)
          }
        />
      </label>
    );
  }

  if (Array.isArray(value))
    return (
      <ArrayContentField
        value={value}
        onChange={onChange}
        label={label}
        path={path}
        media={media}
        teams={teams}
        Field={ContentFields}
      />
    );
  if (value && typeof value === "object")
    return (
      <fieldset className="admin-field-object">
        <legend>{readable(label)}</legend>
        {Object.entries(value).map(([key, v]) => (
          <ContentFields
            key={key}
            value={v}
            label={key}
            path={path ? path + "." + key : key}
            media={media}
            teams={teams}
            onChange={(next) => onChange({ ...value, [key]: next })}
          />
        ))}
      </fieldset>
    );

  return (
    <ScalarContentField
      value={value}
      onChange={onChange}
      label={label}
      media={media}
    />
  );
}
