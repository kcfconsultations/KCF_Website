export function revisionPerson(email, id) {
  if (email) return email;
  if (id === "seed") return "System (initial content)";
  if (id === "demo-seed") return "System (demo content)";
  return "Unknown (not recorded)";
}

export function revisionAction(action) {
  return (
    {
      "save-draft": "Draft saved",
      publish: "Published",
      rollback: "Restored and published",
      unpublish: "Unpublished",
      "legacy-publication": "Published (legacy record)",
    }[action] || "Legacy revision"
  );
}
