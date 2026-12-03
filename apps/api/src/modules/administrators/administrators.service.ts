import { z } from "zod";
import {
  assignableRoleSchema,
  bulkInviteInput,
  kiitWorkspaceEmailSchema,
  OFFICE_ROLE,
} from "@kcf/contracts";
import {
  conflict,
  forbidden,
  notFound,
  unprocessable,
} from "../../shared/errors.js";
import { resolveUnitOfWork, type StoreInput } from "../../uow.js";
import type { Actor } from "../auth/auth.types.js";
import { requireOwner } from "../auth/authorization.js";

const inviteAdminSchema = z.strictObject({
  email: kiitWorkspaceEmailSchema,
  rejectPending: z.boolean().optional(),
  role: assignableRoleSchema,
});

const updateAdminAccessSchema = z.strictObject({
  role: assignableRoleSchema,
  disabled: z.boolean(),
});

export async function listAdministratorsAndInvites(
  store: StoreInput,
  actor: Actor,
) {
  requireOwner(actor);
  const uow = resolveUnitOfWork(store);
  const [invites, users] = await Promise.all([
    uow.administrators.listInvites(),
    uow.administrators.listUsers(),
  ]);
  return { invites, users };
}

export async function inviteAdministrator(
  store: StoreInput,
  actor: Actor,
  rawInput: unknown,
) {
  requireOwner(actor);
  const input = inviteAdminSchema.parse(rawInput);
  const uow = resolveUnitOfWork(store);
  await uow.transaction(async (tx) => {
    if (await tx.administrators.userExistsByEmail(input.email)) {
      throw conflict("This account already exists. Manage its access in Team Access.");
    }
    if (input.rejectPending) {
      const invites = await tx.administrators.listInvites();
      if (invites.some((invite) => invite.email.toLowerCase() === input.email && !invite.accepted_at && new Date(invite.expires_at).getTime() > Date.now())) {
        throw conflict("A pending invitation already exists. Manage it in Team Access.");
      }
    }
    await tx.administrators.upsertInvitation(input.email, input.role, actor.id, input.rejectPending);
    await tx.recordAudit(
      actor.id,
      "invite-admin",
      input.email,
      null,
      input,
      actor.ipHash,
    );
  });
}

export async function bulkInviteAdministrators(
  store: StoreInput,
  actor: Actor,
  rawInput: unknown,
) {
  requireOwner(actor);
  const input = bulkInviteInput.parse(rawInput);
  const uniqueEmails = [...new Set(input.emails.map((e) => e.toLowerCase()))];
  const uow = resolveUnitOfWork(store);

  return uow.transaction(async (tx) => {
    const existingSet =
      await tx.administrators.findExistingLowerEmails(uniqueEmails);
    const toInvite = uniqueEmails.filter((email) => !existingSet.has(email));
    const skipped = uniqueEmails.filter((email) => existingSet.has(email));
    for (const email of toInvite) {
      await tx.administrators.upsertInvitation(email, input.role, actor.id);
    }
    if (toInvite.length > 0) {
      await tx.recordAudit(
        actor.id,
        "bulk-invite-members",
        "admin_invites",
        null,
        { role: input.role, invited: toInvite, skipped },
        actor.ipHash,
      );
    }
    return { invitedCount: toInvite.length, skippedExistingEmails: skipped };
  });
}

export async function revokeAdministratorInvite(
  store: StoreInput,
  actor: Actor,
  inviteId: string,
) {
  requireOwner(actor);
  const uow = resolveUnitOfWork(store);
  await uow.transaction(async (tx) => {
    const existingInvite = await tx.administrators.findInviteById(inviteId);
    if (existingInvite?.role === OFFICE_ROLE) {
      throw forbidden("The KCF Office invitation cannot be revoked via the API");
    }
    await tx.administrators.deleteInvite(inviteId);
    await tx.recordAudit(
      actor.id,
      "revoke-invitation",
      inviteId,
      null,
      null,
      actor.ipHash,
    );
  });
}

export async function updateAdministratorAccess(
  store: StoreInput,
  actor: Actor,
  targetUserId: string,
  rawInput: unknown,
) {
  requireOwner(actor);
  const input = updateAdminAccessSchema.parse(rawInput);
  if (targetUserId === actor.id) {
    throw unprocessable("You cannot change your own administrator access");
  }
  const uow = resolveUnitOfWork(store);

  await uow.transaction(async (tx) => {
    await tx.administrators.lockOwners();
    const before =
      await tx.administrators.findUserAccessForUpdate(targetUserId);
    if (!before) {
      throw notFound("Administrator not found");
    }
    if (before.role === OFFICE_ROLE) {
      throw forbidden(
        "The KCF Office account is immutable and cannot be modified or disabled via the API",
      );
    }
    if (
      before.role === "owner" &&
      (input.disabled || input.role !== "owner") &&
      !(await tx.administrators.hasOtherActiveOwner(targetUserId))
    ) {
      throw unprocessable("At least one active owner must remain");
    }
    await tx.administrators.updateUserAccess(
      targetUserId,
      input.role,
      input.disabled,
    );
    await tx.administrators.deleteUserSessions(targetUserId);
    await tx.recordAudit(
      actor.id,
      "update-admin",
      targetUserId,
      before,
      input,
      actor.ipHash,
    );
  });
}
