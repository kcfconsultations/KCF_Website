import React from "react";
import MemberEntryForm from "../forms/member/MemberEntryForm.jsx";
import TeamEntryForm from "../forms/team/TeamEntryForm.jsx";
import CaseEntryForm from "../forms/case/CaseEntryForm.jsx";
import SimulatorEntryForm from "../forms/simulator/SimulatorEntryForm.jsx";
import GenericEntryForm from "../fields/GenericEntryForm.jsx";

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

  return (
    <GenericEntryForm
      entry={entry}
      media={media}
      teams={teams}
      locked={locked}
      changed={changed}
      onChange={onChange}
      onAction={onAction}
    />
  );
}
