import React from "react";
import { readable } from "../../lib/format.js";
import ArrayContentField from "./fields/ArrayContentField.jsx";
import ScalarContentField from "./fields/ScalarContentField.jsx";
export default function ContentFields({
  value,
  onChange,
  label = "Content",
  path = "",
  media = [],
}) {
  if (Array.isArray(value))
    return (
      <ArrayContentField
        value={value}
        onChange={onChange}
        label={label}
        path={path}
        media={media}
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
