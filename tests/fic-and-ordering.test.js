import assert from "node:assert/strict";
import { test } from "node:test";

function getLeaderRank(member) {
  const role = String(member?.role || "").toLowerCase();
  if (role === "president" || (role.includes("president") && !role.includes("vice"))) return 0;
  if (role.includes("vice president") || role === "vp") return 1;
  return 2;
}

function getTeamMemberRank(member) {
  if (member?.memberType === "senior-executive") return 1;
  if (member?.memberType === "executive") return 2;
  const role = String(member?.role || "").toLowerCase();
  if (role.includes("senior")) return 1;
  return 3;
}

test("same bracket members (e.g. executives in web domain) are ordered by Display Order", () => {
  const webExecutives = [
    { name: "Charlie", memberType: "executive", order: 5, teamSlugs: ["web-architecture"] },
    { name: "Alice", memberType: "executive", order: 1, teamSlugs: ["web-architecture"] },
    { name: "Bob", memberType: "executive", order: 3, teamSlugs: ["web-architecture"] },
    { name: "David", memberType: "executive", order: 3, teamSlugs: ["web-architecture"] },
  ];

  const sorted = [...webExecutives].sort(
    (a, b) =>
      getTeamMemberRank(a) - getTeamMemberRank(b) ||
      (a.order ?? 0) - (b.order ?? 0) ||
      a.name.localeCompare(b.name),
  );

  assert.equal(sorted[0].name, "Alice"); // order: 1
  assert.equal(sorted[1].name, "Bob");   // order: 3 (alphabetical before David)
  assert.equal(sorted[2].name, "David"); // order: 3
  assert.equal(sorted[3].name, "Charlie"); // order: 5
});

test("senior executives precede executives in practice wings, and within each bracket order by Display Order", () => {
  const teamMembers = [
    { name: "Junior One", memberType: "executive", order: 1 },
    { name: "Senior Two", memberType: "senior-executive", order: 2 },
    { name: "Junior Two", memberType: "executive", order: 0 },
    { name: "Senior One", memberType: "senior-executive", order: 1 },
  ];

  const sorted = [...teamMembers].sort(
    (a, b) =>
      getTeamMemberRank(a) - getTeamMemberRank(b) ||
      (a.order ?? 0) - (b.order ?? 0) ||
      a.name.localeCompare(b.name),
  );

  // Bracket 1: senior-executives (Senior One: 1, Senior Two: 2)
  assert.equal(sorted[0].name, "Senior One");
  assert.equal(sorted[1].name, "Senior Two");
  // Bracket 2: executives (Junior Two: 0, Junior One: 1)
  assert.equal(sorted[2].name, "Junior Two");
  assert.equal(sorted[3].name, "Junior One");
});

test("executive board members with equal rank are sorted by Display Order", () => {
  const leaders = [
    { name: "VP Operations", role: "Vice President", memberType: "leadership", order: 10 },
    { name: "President", role: "President", memberType: "leadership", order: 5 },
    { name: "VP Technology", role: "Vice President", memberType: "leadership", order: 2 },
  ];

  const sorted = [...leaders].sort(
    (a, b) =>
      getLeaderRank(a) - getLeaderRank(b) ||
      (a.order ?? 0) - (b.order ?? 0) ||
      a.name.localeCompare(b.name),
  );

  assert.equal(sorted[0].name, "President"); // rank 0
  assert.equal(sorted[1].name, "VP Technology"); // rank 1, order 2
  assert.equal(sorted[2].name, "VP Operations"); // rank 1, order 10
});

test("FIC self-update excludeId logic allows updating without triggering singleton collision", () => {
  const activeFicRecord = { id: "fic-uuid-1", slug: "debasis-das", memberType: "fic" };

  function checkFicSingleton(existingRecords, candidateId, memberType) {
    if (memberType !== "fic") return true;
    const existing = existingRecords.find(
      (r) => r.memberType === "fic" && r.id !== candidateId,
    );
    if (existing) {
      throw new Error("A Faculty in Charge (FIC) member already exists. Only one FIC is permitted.");
    }
    return true;
  }

  const existing = [activeFicRecord];

  // Self-update by the FIC card itself (candidateId === activeFicRecord.id)
  assert.doesNotThrow(() => {
    checkFicSingleton(existing, "fic-uuid-1", "fic");
  });

  // Attempting to create a second FIC card (new entry with no candidate ID or different ID)
  assert.throws(
    () => {
      checkFicSingleton(existing, "new-member-uuid", "fic");
    },
    /A Faculty in Charge \(FIC\) member already exists/,
  );

  // Regular members can update themselves freely to non-FIC types
  assert.doesNotThrow(() => {
    checkFicSingleton(existing, "member-uuid-2", "executive");
    checkFicSingleton(existing, "member-uuid-2", "leadership");
    checkFicSingleton(existing, "member-uuid-2", "senior-executive");
    checkFicSingleton(existing, "member-uuid-2", "alumni");
  });
});
