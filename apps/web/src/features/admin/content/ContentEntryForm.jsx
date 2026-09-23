import React from "react";
import ContentFields from "./ContentFields.jsx";
import { mergeSection, sectionFields } from "./content-sections.js";

export default function ContentEntryForm({
  entry,
  section,
  media,
  locked,
  settings,
  onChange,
  onAction,
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onAction("save");
      }}
    >
      <fieldset disabled={locked} className="content-edit-fields">
        <legend>Current settings</legend>
        {!section.direct && (
          <>
            <label>
              Slug
              <input
                value={entry.slug}
                disabled={!!entry.id}
                required
                pattern="[a-z0-9][a-z0-9-]*"
                onChange={(event) =>
                  onChange({ ...entry, slug: event.target.value })
                }
              />
            </label>
            <label>
              Order
              <input
                type="number"
                min={0}
                value={entry.order}
                onChange={(event) =>
                  onChange({ ...entry, order: Number(event.target.value) })
                }
              />
            </label>
            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={entry.enabled}
                onChange={(event) =>
                  onChange({ ...entry, enabled: event.target.checked })
                }
              />
              Enabled in published website
            </label>
          </>
        )}
        <ContentFields
          value={
            settings ? sectionFields(entry.payload, section.key) : entry.payload
          }
          media={media}
          onChange={(payload) =>
            onChange({
              ...entry,
              payload: settings
                ? mergeSection(entry.payload, payload)
                : payload,
            })
          }
        />
        <button className="admin-primary" type="submit">
          Save draft
        </button>
      </fieldset>
    </form>
  );
}
