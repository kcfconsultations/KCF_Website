import React from "react";
import { readable } from "./admin-format";
function blank(value) {
  if (Array.isArray(value)) return [];
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, blank(v)]),
    );
  return typeof value === "boolean"
    ? false
    : typeof value === "number"
      ? 0
      : "";
}
const choices = {
  memberType: ["leadership", "member", "alumni", "mentor"],
  icon: ["BookOpen", "Trophy", "Briefcase", "Lightbulb"],
  schemaType: ["WebPage", "CollectionPage", "ContactPage"],
};
export default function ContentFields({
  value,
  onChange,
  label = "Content",
  path = "",
  media = [],
}) {
  if (Array.isArray(value)) {
    const prototype = path.endsWith("socialLinks")
      ? { name: "", url: "" }
      : path.endsWith("footerContacts")
        ? { label: "", text: "", url: "" }
        : path.endsWith("links") || path.endsWith("channels")
          ? { label: "", url: "" }
          : path.endsWith("options")
            ? { text: "", correct: false, feedback: "" }
            : path.endsWith("steps")
              ? {
                  question: "",
                  options: [
                    { text: "", correct: true, feedback: "" },
                    { text: "", correct: false, feedback: "" },
                  ],
                }
              : value[0] || "";
    return (
      <fieldset>
        <legend>{readable(label)}</legend>
        {value.map((item, i) => (
          <div key={i} className="admin-array-item">
            <ContentFields
              value={item}
              label={`${label} ${i + 1}`}
              path={path + "." + i}
              media={media}
              onChange={(next) =>
                onChange(value.map((v, n) => (n === i ? next : v)))
              }
            />
            <div className="admin-actions">
              <button
                type="button"
                onClick={() => onChange(value.filter((_, n) => n !== i))}
              >
                Remove
              </button>
              <button
                type="button"
                disabled={!i}
                onClick={() => {
                  const next = [...value];
                  [next[i - 1], next[i]] = [next[i], next[i - 1]];
                  onChange(next);
                }}
              >
                Move up
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange([
              ...value,
              path.endsWith("steps") ? prototype : blank(prototype),
            ])
          }
        >
          Add{" "}
          {path.endsWith("socialLinks")
            ? "social link"
            : path.endsWith("footerContacts")
              ? "contact item"
              : label}
        </button>
      </fieldset>
    );
  }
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
            onChange={(next) => onChange({ ...value, [key]: next })}
          />
        ))}
      </fieldset>
    );
  if (typeof value === "boolean")
    return (
      <label className="admin-checkbox">
        <input
          aria-label={label}
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
        />
        {readable(label)}
      </label>
    );
  if (choices[label])
    return (
      <label>
        {readable(label)}
        <select
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {choices[label].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    );
  if (["logoUrl", "socialImageUrl", "photo", "cover"].includes(label))
    return (
      <label className="admin-media-field">
        {readable(label)}
        <select
          aria-label={label}
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Select media</option>
          {value && <option value={value}>{value}</option>}
          {media
            .filter((m) => m.status === "ready")
            .map((m) => (
              <option key={m.id} value={m.url}>
                {m.name} — {m.alt || "missing alt text"}
              </option>
            ))}
        </select>
        {value && (
          <img
            className="admin-image-selection"
            src={value}
            alt="Selected content preview"
            loading="lazy"
          />
        )}
      </label>
    );
  if (typeof value === "number" || value === null)
    return (
      <label>
        {readable(label)}
        <input
          aria-label={label}
          type="number"
          value={value ?? ""}
          onChange={(e) =>
            onChange(e.target.value === "" ? null : Number(e.target.value))
          }
        />
      </label>
    );
  const longText =
    /description|biography|overview|disclosure|feedback|question|body|content|summary|challenge|solution|impact|insight|highlights|achievements/i.test(
      label,
    );
  const Field = longText ? "textarea" : "input";
  return (
    <label className={longText ? "admin-long-field" : undefined}>
      {readable(label)}
      <Field
        aria-label={label}
        {...(longText ? { rows: 4 } : { type: "text" })}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
