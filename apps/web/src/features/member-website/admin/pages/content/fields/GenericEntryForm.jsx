import React from "react";
import ContentFields from "./ContentFields.jsx";
export default function GenericEntryForm({
  entry,
  media,
  teams,
  locked,
  changed,
  onChange,
  onAction,
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (locked || !changed) return;
        onAction("save");
      }}
    >
      <fieldset disabled={locked} className="content-edit-fields">
        <legend>Current settings</legend>
        <label>
          Slug
          <input
            value={entry.slug}
            disabled={Boolean(entry.id)}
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
        <ContentFields
          value={entry.payload}
          media={media}
          teams={teams}
          onChange={(payload) => onChange({ ...entry, payload })}
        />
        <div className="flex justify-end pt-2">
          <button
            className="admin-primary inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-lg text-white bg-[var(--member-accent)] hover:opacity-90 disabled:opacity-40 transition-opacity"
            type="submit"
            disabled={locked || !changed}
          >
            Save draft
          </button>
        </div>
      </fieldset>
    </form>
  );
}
