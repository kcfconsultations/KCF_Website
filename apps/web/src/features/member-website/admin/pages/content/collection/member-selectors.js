function getLeaderRank(member) {
  const role = String(member?.role || "").toLowerCase();
  if (
    role === "president" ||
    (role.includes("president") && !role.includes("vice"))
  )
    return 0;
  if (/vice[\s-]+president/.test(role) || role === "vp") return 1;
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

function saved(record) {
  return record.savedEntry || record.entry;
}

function compareOrderAndName(a, b, aName = "", bName = "") {
  return (
    Number(a?.order ?? 0) - Number(b?.order ?? 0) ||
    String(aName || "").localeCompare(String(bName || ""))
  );
}

function compareLeadership(a, b) {
  const sa = saved(a);
  const sb = saved(b);
  return (
    getLeaderRank(sa.payload) - getLeaderRank(sb.payload) ||
    compareOrderAndName(sa, sb, sa.payload?.name, sb.payload?.name)
  );
}

function compareTeamMember(a, b) {
  const sa = saved(a);
  const sb = saved(b);
  return (
    getTeamMemberRank(sa.payload) - getTeamMemberRank(sb.payload) ||
    compareOrderAndName(sa, sb, sa.payload?.name, sb.payload?.name)
  );
}

function compareAlumni(a, b) {
  const sa = saved(a);
  const sb = saved(b);
  return compareOrderAndName(sa, sb, sa.payload?.name, sb.payload?.name);
}

function hasAssignedTeam(record, teamList) {
  const slugs = saved(record).payload?.teamSlugs;
  return Boolean(slugs?.length) && teamList.some((t) => slugs.includes(t.slug));
}

export function selectMemberGroups(visibleRecords, rows) {
  const teams = rows
    .filter(
      (r) => r.type === "team" && !r.deleted_at && r.slug !== "faculty-advisory",
    )
    .sort((a, b) =>
      compareOrderAndName(
        a,
        b,
        a.payload?.name || a.slug,
        b.payload?.name || b.slug,
      ),
    );

  // Group and sort by each record's saved baseline so unsaved edits never move entries mid-edit.
  const mentorRecord =
    visibleRecords.find((r) => isFicPayload(saved(r).payload, saved(r).slug)) ||
    null;

  const studentRecords = visibleRecords.filter(
    (r) => !isFicPayload(saved(r).payload, saved(r).slug),
  );

  const leadershipRecords = studentRecords
    .filter((r) => saved(r).payload?.memberType === "leadership")
    .sort(compareLeadership);

  const activeStudentRecords = studentRecords.filter(
    (r) =>
      saved(r).payload?.memberType !== "leadership" &&
      saved(r).payload?.memberType !== "alumni",
  );

  const alumniRecords = studentRecords
    .filter((r) => saved(r).payload?.memberType === "alumni")
    .sort(compareAlumni);

  const nonMetaTeams = teams.filter((t) => t.slug !== "executive-board");

  const practiceTeamSections = nonMetaTeams.map((team) => ({
    team,
    members: activeStudentRecords
      .filter((r) => saved(r).payload?.teamSlugs?.includes(team.slug))
      .sort(compareTeamMember),
  }));

  const unassignedMembers = activeStudentRecords
    .filter((r) => !hasAssignedTeam(r, nonMetaTeams))
    .sort(compareTeamMember);

  const alumniTeamSections = nonMetaTeams
    .map((team) => ({
      team,
      members: alumniRecords.filter((r) =>
        saved(r).payload?.teamSlugs?.includes(team.slug),
      ),
    }))
    .filter((section) => section.members.length > 0);

  const generalAlumni = alumniRecords.filter(
    (r) => !hasAssignedTeam(r, nonMetaTeams),
  );

  return {
    teams,
    mentorRecord,
    leadershipRecords,
    practiceTeamSections,
    unassignedMembers,
    alumniRecords,
    nonMetaTeams,
    alumniTeamSections,
    generalAlumni,
  };
}
