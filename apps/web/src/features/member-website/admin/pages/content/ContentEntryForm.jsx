import React from "react";
import MemberEntryForm from "./MemberEntryForm.jsx";
import TeamEntryForm from "./forms/TeamEntryForm.jsx";
import CaseEntryForm from "./forms/CaseEntryForm.jsx";
import SimulatorEntryForm from "./forms/SimulatorEntryForm.jsx";
import ContentFields from "./ContentFields.jsx";

export default function ContentEntryForm({
  entry,
  section: _section,
  media,
  teams = [],
  existingSlugs = new Set(),
  locked,
  changed = false,
  onChange,
  onAction,
}) {
  if (entry.type === "member") {
    return (
      <MemberEntryForm
        entry={entry}
        teams={teams}
        existingSlugs={existingSlugs}
        locked={locked}
        changed={changed}
        onChange={onChange}
        onAction={onAction}
      />
    );
  }

  if (entry.type === "team") {
    return (
      <TeamEntryForm
        entry={entry}
        locked={locked}
        changed={changed}
        onChange={onChange}
        onAction={onAction}
      />
    );
  }

  if (entry.type === "case-study") {
    return (
      <CaseEntryForm
        entry={entry}
        locked={locked}
        changed={changed}
        onChange={onChange}
        onAction={onAction}
      />
    );
  }

  if (entry.type === "simulator-case") {
    return (
      <SimulatorEntryForm
        entry={entry}
        locked={locked}
        changed={changed}
        onChange={onChange}
        onAction={onAction}
      />
    );
  }

  // Fallback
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
