import React from "react";
import { readable } from "../../../lib/format.js";
import { choices } from "./field-model.js";
export default function ScalarContentField({ value, onChange, label, media }) {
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
