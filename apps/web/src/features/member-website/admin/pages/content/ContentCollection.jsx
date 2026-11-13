import React from "react";
import SearchField from "../../../components/SearchField.jsx";
import AdminToolbar from "../../components/AdminToolbar.jsx";
import ContentCollectionToolbar from "./ContentCollectionToolbar.jsx";
import ContentCollectionEntry from "./ContentCollectionEntry.jsx";

function getLeaderRank(member) {
  const role = String(member?.role || "").toLowerCase();
  if (role === "president" || (role.includes("president") && !role.includes("vice"))) return 0;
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

export default function ContentCollection({ workspace, isOwner }) {
  const { query, setQuery, section, visibleRecords, rows = [], view, workspaceMessage } =
    workspace;

  const isMembersSection = section.key === "members";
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

  return (
    <>
      <ContentCollectionToolbar workspace={workspace} isOwner={isOwner} />
      <AdminToolbar countLabel={`${visibleRecords.length} shown`}>
        <SearchField
          value={query}
          onChange={setQuery}
          label={`Search ${section.label.toLowerCase()}`}
          placeholder="Search by title or slug…"
        />
      </AdminToolbar>
      {query && (
        <p className="content-help">
          Open editors stay visible so your work is not hidden by search.
        </p>
      )}
      {view === "archived" && (
        <p className="content-help">
          This archive is shared by all administrators and editors. Archiving
          unpublishes the entry from the live website and moves it to this tab.
        </p>
      )}
      {view === "deleted" && (
        <p className="content-help">
          Owners can inspect retained history here. Deleted entries cannot be
          edited or republished.
        </p>
      )}
      {workspaceMessage && <p role="status">{workspaceMessage}</p>}
      {!visibleRecords.length && (
        <p className="admin-empty">
          {query ? (
            "No matching records. Try another title or slug."
          ) : (
            <>
              No {view === "active" ? "" : view + " "}
              {section.label.toLowerCase()} yet.
            </>
          )}
        </p>
      )}

      {isMembersSection ? (
        <div className="space-y-8 mt-6">
          {/* Faculty in Charge Dedicated Slot */}
          {mentorRecord && (
            <div className="p-4 rounded-xl border border-[var(--member-warn-border)] bg-[var(--member-warn-bg)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[var(--member-warn-ink)] font-bold">
                  Faculty in Charge (Dedicated Seat)
                </span>
                <span className="text-xs text-[var(--member-muted)]">Permanent Institutional Seat</span>
              </div>
              <ContentCollectionEntry
                key={mentorRecord.key}
                editorKey={mentorRecord.key}
                entry={mentorRecord.entry}
                workspace={workspace}
                isOwner={isOwner}
              />
            </div>
          )}

          {/* 1. The Executive Board */}
          {leadershipRecords.length > 0 && (
            <section className="space-y-3">
              <div className="border-b border-[var(--member-line)] pb-2">
                <h3 className="text-lg font-bold text-[var(--member-ink)] flex items-center gap-2">
                  <span>The Executive Board</span>
                  <span className="text-xs font-mono bg-[var(--member-tint)] text-[var(--member-accent)] px-2 py-0.5 rounded border border-[var(--member-accent-border)]">
                    Leadership
                  </span>
                </h3>
              </div>
              <div className="space-y-2">
                {leadershipRecords.map(({ key, entry }) => (
                  <ContentCollectionEntry
                    key={key}
                    editorKey={key}
                    entry={entry}
                    workspace={workspace}
                    isOwner={isOwner}
                  />
                ))}
              </div>
            </section>
          )}

          {/* 2. Practice Teams */}
          {practiceTeamSections.map(({ team, members }) => (
            <section key={team.slug} className="space-y-3">
              <div className="border-b border-[var(--member-line)] pb-2 flex items-center justify-between">
                <h3 className="text-lg font-bold text-[var(--member-ink)] flex items-center gap-2">
                  <span>{team.payload?.name || team.slug}</span>
                  <span className="text-xs text-[var(--member-muted)] font-mono">({members.length})</span>
                </h3>
                <span className="text-xs font-mono text-[var(--member-muted)]">Domain Practice Wing</span>
              </div>
              {members.length > 0 ? (
                <div className="space-y-2">
                  {members.map(({ key, entry }) => (
                    <ContentCollectionEntry
                      key={key}
                      editorKey={key}
                      entry={entry}
                      workspace={workspace}
                      isOwner={isOwner}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-sm font-mono text-[var(--member-muted)] py-2">
                  No active members assigned to this team.
                </p>
              )}
            </section>
          ))}

          {/* 3. Unassigned Members */}
          {unassignedMembers.length > 0 && (
            <section className="space-y-3">
              <div className="border-b border-[var(--member-line)] pb-2">
                <h3 className="text-base font-bold text-[var(--member-muted)]">
                  General / Unassigned Members ({unassignedMembers.length})
                </h3>
              </div>
              <div className="space-y-2">
                {unassignedMembers.map(({ key, entry }) => (
                  <ContentCollectionEntry
                    key={key}
                    editorKey={key}
                    entry={entry}
                    workspace={workspace}
                    isOwner={isOwner}
                  />
                ))}
              </div>
            </section>
          )}

          {/* 4. Collapsible Alumni Section */}
          {alumniRecords.length > 0 && (
            <details className="p-4 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-4 shadow-xs" open={Boolean(query)}>
              <summary className="font-bold text-base text-[var(--member-ink)] cursor-pointer flex items-center justify-between">
                <span>Alumni Directory ({alumniRecords.length})</span>
                <span className="text-xs font-mono text-[var(--member-muted)]">Click to expand / collapse</span>
              </summary>
              <div className="space-y-6 pt-3">
                {nonMetaTeams.map((team) => {
                  const teamAlumni = alumniRecords.filter((r) =>
                    r.entry.payload?.teamSlugs?.includes(team.slug),
                  );
                  if (!teamAlumni.length) return null;
                  return (
                    <div key={team.slug} className="space-y-2 pl-2 border-l-2 border-[var(--member-line)]">
                      <h4 className="text-sm font-semibold text-[var(--member-muted)]">
                        {team.payload?.name || team.slug} ({teamAlumni.length})
                      </h4>
                      <div className="space-y-2">
                        {teamAlumni.map(({ key, entry }) => (
                          <ContentCollectionEntry
                            key={key}
                            editorKey={key}
                            entry={entry}
                            workspace={workspace}
                            isOwner={isOwner}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
                {alumniRecords.some(
                  (r) =>
                    !r.entry.payload?.teamSlugs?.length ||
                    !teams.some((t) => r.entry.payload?.teamSlugs?.includes(t.slug)),
                ) && (
                  <div className="space-y-2 pl-2 border-l-2 border-[var(--member-line)]">
                    <h4 className="text-sm font-semibold text-[var(--member-muted)]">General Alumni</h4>
                    <div className="space-y-2">
                      {alumniRecords
                        .filter(
                          (r) =>
                            !r.entry.payload?.teamSlugs?.length ||
                            !teams.some((t) =>
                              r.entry.payload?.teamSlugs?.includes(t.slug),
                            ),
                        )
                        .map(({ key, entry }) => (
                          <ContentCollectionEntry
                            key={key}
                            editorKey={key}
                            entry={entry}
                            workspace={workspace}
                            isOwner={isOwner}
                          />
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </details>
          )}
        </div>
      ) : (
        visibleRecords.map(({ key, entry }) => (
          <ContentCollectionEntry
            key={key}
            editorKey={key}
            entry={entry}
            workspace={workspace}
            isOwner={isOwner}
          />
        ))
      )}
    </>
  );
}
