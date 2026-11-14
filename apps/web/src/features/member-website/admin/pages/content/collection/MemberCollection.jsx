import React from "react";
import ContentCollectionEntry from "./ContentCollectionEntry.jsx";
import { selectMemberGroups } from "./member-selectors.js";
export default function MemberCollection({ workspace, isOwner }) {
  const { query, visibleRecords, rows = [] } = workspace;
  const {
    teams,
    mentorRecord,
    leadershipRecords,
    practiceTeamSections,
    unassignedMembers,
    alumniRecords,
    nonMetaTeams,
  } = selectMemberGroups(visibleRecords, rows);
  return (
    <div className="space-y-8 mt-6">
      {/* Faculty in Charge Dedicated Slot */}
      {mentorRecord && (
        <div className="p-4 rounded-xl border border-[var(--member-warn-border)] bg-[var(--member-warn-bg)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--member-warn-ink)] font-bold">
              Faculty in Charge (Dedicated Seat)
            </span>
            <span className="text-xs text-[var(--member-muted)]">
              Permanent Institutional Seat
            </span>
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
              <span className="text-xs text-[var(--member-muted)] font-mono">
                ({members.length})
              </span>
            </h3>
            <span className="text-xs font-mono text-[var(--member-muted)]">
              Domain Practice Wing
            </span>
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
        <details
          className="p-4 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-4 shadow-xs"
          open={Boolean(query)}
        >
          <summary className="font-bold text-base text-[var(--member-ink)] cursor-pointer flex items-center justify-between">
            <span>Alumni Directory ({alumniRecords.length})</span>
            <span className="text-xs font-mono text-[var(--member-muted)]">
              Click to expand / collapse
            </span>
          </summary>
          <div className="space-y-6 pt-3">
            {nonMetaTeams.map((team) => {
              const teamAlumni = alumniRecords.filter((r) =>
                r.entry.payload?.teamSlugs?.includes(team.slug),
              );
              if (!teamAlumni.length) return null;
              return (
                <div
                  key={team.slug}
                  className="space-y-2 pl-2 border-l-2 border-[var(--member-line)]"
                >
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
                !teams.some((t) =>
                  r.entry.payload?.teamSlugs?.includes(t.slug),
                ),
            ) && (
              <div className="space-y-2 pl-2 border-l-2 border-[var(--member-line)]">
                <h4 className="text-sm font-semibold text-[var(--member-muted)]">
                  General Alumni
                </h4>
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
  );
}
