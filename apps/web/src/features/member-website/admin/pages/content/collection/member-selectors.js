function getLeaderRank(member) {
  const role = String(member?.role || "").toLowerCase();
  if (
    role === "president" ||
    (role.includes("president") && !role.includes("vice"))
  )
    return 0;
  if (role.includes("vice president") || role === "vp") return 1;
  return 2;
}

function getTeamMemberRank(payload) {
  if (payload?.memberType === "senior-executive") return 1;
  if (payload?.memberType === "executive") return 2;
  const role = String(payload?.role || "").toLowerCase();
  if (role.includes("senior")) return 1;
  return 3;
}

function isFicPayload(payload, slug) {
  return (
    payload?.memberType === "fic" ||
    payload?.memberType === "mentor" ||
    slug === "debasis-das" ||
    slug === "faculty-in-charge"
  );
}

export function selectMemberGroups(visibleRecords, rows) {
  const isMembersSection = true;
  const teams = rows.filter(
    (r) => r.type === "team" && !r.deleted_at && r.slug !== "faculty-advisory",
  );

  const mentorRecord = isMembersSection
    ? visibleRecords.find((r) => isFicPayload(r.entry.payload, r.entry.slug))
    : null;

  const studentRecords = isMembersSection
    ? visibleRecords.filter((r) => !isFicPayload(r.entry.payload, r.entry.slug))
    : visibleRecords;

  const leadershipRecords = isMembersSection
    ? studentRecords
        .filter((r) => r.entry.payload?.memberType === "leadership")
        .sort(
          (a, b) =>
            getLeaderRank(a.entry.payload) - getLeaderRank(b.entry.payload) ||
            (a.entry.order ?? 0) - (b.entry.order ?? 0) ||
            (a.entry.payload?.name || "").localeCompare(
              b.entry.payload?.name || "",
            ),
        )
    : [];

  const activeStudentRecords = isMembersSection
    ? studentRecords.filter(
        (r) =>
          r.entry.payload?.memberType !== "leadership" &&
          r.entry.payload?.memberType !== "alumni",
      )
    : [];

  const alumniRecords = isMembersSection
    ? studentRecords
        .filter((r) => r.entry.payload?.memberType === "alumni")
        .sort(
          (a, b) =>
            (a.entry.order ?? 0) - (b.entry.order ?? 0) ||
            (a.entry.payload?.name || "").localeCompare(
              b.entry.payload?.name || "",
            ),
        )
    : [];

  const nonMetaTeams = teams.filter((t) => t.slug !== "executive-board");

  const practiceTeamSections = isMembersSection
    ? nonMetaTeams.map((team) => {
        const teamMembers = activeStudentRecords
          .filter((r) => r.entry.payload?.teamSlugs?.includes(team.slug))
          .sort(
            (a, b) =>
              getTeamMemberRank(a.entry.payload) -
                getTeamMemberRank(b.entry.payload) ||
              (a.entry.order ?? 0) - (b.entry.order ?? 0) ||
              (a.entry.payload?.name || "").localeCompare(
                b.entry.payload?.name || "",
              ),
          );
        return { team, members: teamMembers };
      })
    : [];

  const unassignedMembers = isMembersSection
    ? activeStudentRecords
        .filter(
          (r) =>
            !r.entry.payload?.teamSlugs?.length ||
            !nonMetaTeams.some((t) =>
              r.entry.payload?.teamSlugs?.includes(t.slug),
            ),
        )
        .sort(
          (a, b) =>
            getTeamMemberRank(a.entry.payload) -
              getTeamMemberRank(b.entry.payload) ||
            (a.entry.order ?? 0) - (b.entry.order ?? 0) ||
            (a.entry.payload?.name || "").localeCompare(
              b.entry.payload?.name || "",
            ),
        )
    : [];

  return {
    teams,
    mentorRecord,
    leadershipRecords,
    practiceTeamSections,
    unassignedMembers,
    alumniRecords,
    nonMetaTeams,
  };
}
