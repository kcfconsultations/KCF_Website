import React from "react";
import { readable } from "../../../lib/format.js";
import { blank } from "./field-model.js";
export default function ArrayContentField({
  value,
  onChange,
  label,
  path,
  media,
  teams = [],
  Field,
}) {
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
          <Field
            value={item}
            label={`${label} ${i + 1}`}
            path={path + "." + i}
            media={media}
            teams={teams}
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
