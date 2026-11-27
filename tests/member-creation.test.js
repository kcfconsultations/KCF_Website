import assert from "node:assert/strict";
import { test } from "node:test";
import { contentSchemas } from "@kcf/contracts";
import { memberTemplate } from "../apps/web/src/features/member-website/admin/pages/content/forms/member/member-model.js";
import { memberInvitation } from "../apps/web/src/features/member-website/admin/pages/content/forms/member/member-invitation.js";
import { registerConfirmDispatcher, requestConfirm } from "../apps/web/src/features/member-website/components/confirm.js";
import { inviteAdministrator } from "../apps/api/src/modules/administrators/administrators.service.ts";

test("member profiles permit missing email and type without assigning access", () => {
  assert.equal(contentSchemas.member.safeParse({ ...memberTemplate, name: "Test Member", role: "Consultant" }).success, true);
  assert.ok(memberInvitation(memberTemplate).reason);
  for (const memberType of ["", "fic", "alumni"]) {
    assert.ok(memberInvitation({ memberType, kiitEmail: "test@kiit.ac.in" }).reason);
  }
});

test("member invitation eligibility maps roles and requires a valid KIIT email", () => {
  for (const [memberType, role] of [["executive", "member"], ["senior-executive", "member"], ["leadership", "editor"]]) {
    assert.deepEqual(memberInvitation({ memberType, kiitEmail: " TEST@KIIT.AC.IN " }), { role, email: "test@kiit.ac.in", reason: "" });
    for (const kiitEmail of ["", "bad", "a@@kiit.ac.in", "a@example.com"]) {
      assert.ok(memberInvitation({ memberType, kiitEmail }).reason);
    }
  }
});

test("invitation action preserves owner authorization and existing access", async () => {
  let queued = 0;
  let existing = false;
  let pending = false;
  const store = {
    transaction: async (fn) => fn(store),
    recordAudit: async () => {}, enqueueJob: async () => {},
    administrators: {
      userExistsByEmail: async () => existing,
      listInvites: async () => pending ? [{ email: "test@kiit.ac.in", expires_at: new Date(Date.now() + 60000), accepted_at: null }] : [],
      upsertInvitation: async () => { queued++; },
    },
  };
  const input = { email: "test@kiit.ac.in", role: "member", rejectPending: true };
  for (const role of ["editor", "member"]) {
    await assert.rejects(inviteAdministrator(store, { id: role, role }, input), /Owner permission/);
  }
  const owner = { id: "owner", role: "owner" };
  existing = true;
  await assert.rejects(inviteAdministrator(store, owner, input), /already exists/);
  existing = false;
  pending = true;
  await assert.rejects(inviteAdministrator(store, owner, input), /pending invitation/);
  assert.equal(queued, 0);
  pending = false;
  await inviteAdministrator(store, owner, input);
  assert.equal(queued, 1);
});

test("requestConfirm routes confirmation prompts through the registered custom dialog dispatcher", async () => {
  const captured = [];
  const unregister = registerConfirmDispatcher((detail) => {
    captured.push(detail);
    return detail.tone === "danger";
  });

  try {
    const accepted = await requestConfirm({
      title: "Delete entity?",
      message: "Delete Member entry permanently? This cannot be undone.",
      confirmLabel: "Delete permanently",
      cancelLabel: "Keep entity",
      tone: "danger",
    });
    assert.equal(accepted, true);
    assert.equal(captured.length, 1);
    assert.equal(captured[0].title, "Delete entity?");
    assert.equal(captured[0].confirmLabel, "Delete permanently");
    assert.equal(captured[0].cancelLabel, "Keep entity");
    assert.equal(captured[0].tone, "danger");

    const dismissed = await requestConfirm("Discard this member's unsaved changes?");
    assert.equal(dismissed, false);
    assert.equal(captured.length, 2);
    assert.equal(captured[1].title, "Confirm action");
    assert.equal(captured[1].message, "Discard this member's unsaved changes?");
    assert.equal(captured[1].tone, "warning");
  } finally {
    unregister();
  }
});
