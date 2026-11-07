import React from "react";
import ProofLinkPills from "./ProofLinkPills.jsx";

export default function SubmissionPreview({
  heading,
  meta,
  note,
  emptyNote,
  links,
  iconSize = 12,
}) {
  const displayNote = note || emptyNote;

  return (
    <div className="tasks-submission-preview">
      {heading && <strong>{heading}</strong>}
      {meta && <small className="tasks-muted">{meta}</small>}
      {displayNote && <p>{displayNote}</p>}
      <ProofLinkPills links={links} iconSize={iconSize} />
    </div>
  );
}
