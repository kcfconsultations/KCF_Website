import React from "react";
import ContentCollectionEntry from "./ContentCollectionEntry.jsx";
import { selectMemberGroups } from "./member-selectors.js";
import { resolveEntryState } from "../../../lib/entry-state.js";

const STATE_PRIORITY = [
  "unsaved",
  "deleted",
  "unpublished",
  "saved-unpublished",
  "archived",
];

function highestPriorityGroupState(records, editors) {
  const nonPublished = records
    .map(({ key, entry }) => resolveEntryState(entry, editors?.[key]))
    .filter((s) => !s.isPublishedNormal);
  if (!nonPublished.length) return { count: 0, visualState: "published" };
  const visualState =
    STATE_PRIORITY.find((state) =>
      nonPublished.some((s) => s.visualState === state),
    ) || nonPublished[0].visualState;
  return { count: nonPublished.length, visualState };
}

export default function MemberCollection({ workspace, isOwner }) {
  const { query, visibleRecords, rows = [], editors = {} } = workspace;
  const {
    mentorRecord,
    leadershipRecords,
    practiceTeamSections,
    unassignedMembers,
    alumniRecords,
    alumniTeamSections,
    generalAlumni,
  } = selectMemberGroups(visibleRecords, rows);
  const alumniGroupStatus = highestPriorityGroupState(alumniRecords, editors);
  return (
    <div className="space-y-8 mt-6">
      {/* Faculty in Charge Dedicated Slot */}
      {mentorRecord && (
        <div className="p-4 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface-elevated)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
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
          className="content-group-collapse p-4 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-4 shadow-xs"
          data-group-state={alumniGroupStatus.visualState}
          open={Boolean(query)}
        >
          <summary className="font-bold text-base text-[var(--member-ink)] cursor-pointer flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 flex-wrap">
              <span>Alumni Directory ({alumniRecords.length})</span>
              {alumniGroupStatus.count > 0 && (
                <span
                  className="content-entry-status content-group-status"
                  data-entry-state={alumniGroupStatus.visualState}
                >
                  {alumniGroupStatus.count} unpublished / draft
                </span>
              )}
            </span>
            <span className="text-xs font-mono text-[var(--member-muted)]">
              Click to expand / collapse
            </span>
          </summary>
          <div className="space-y-6 pt-3">
            {alumniTeamSections.map(({ team, members: teamAlumni }) => (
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
            ))}
            {generalAlumni.length > 0 && (
              <div className="space-y-2 pl-2 border-l-2 border-[var(--member-line)]">
                <h4 className="text-sm font-semibold text-[var(--member-muted)]">
                  General Alumni
                </h4>
                <div className="space-y-2">
                  {generalAlumni.map(({ key, entry }) => (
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
