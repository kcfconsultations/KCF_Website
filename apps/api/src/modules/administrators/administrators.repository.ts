import { and, asc, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { conflict } from "../../shared/errors.js";
import { OFFICE_ROLE, type WorkspaceRole } from "@kcf/contracts";
import { getDrizzle, schema, type Queryable } from "../../db/index.js";

export interface AdminInviteRecord {
  id: string;
  email: string;
  role: string;
  expires_at: Date;
  inviter: string | null;
  accepted_at: Date | null;
  created_at: Date;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  disabled: boolean;
}

export interface AdministratorsRepository {
  listInvites(): Promise<AdminInviteRecord[]>;
  findInviteById(id: string): Promise<{ id: string; email: string; role: string } | undefined>;
  listUsers(): Promise<AdminUserRecord[]>;
  userExistsByEmail(email: string): Promise<boolean>;
  findExistingLowerEmails(lowerEmails: string[]): Promise<Set<string>>;
  upsertInvitation(
    email: string,
    role: WorkspaceRole,
    inviterId: string,
    rejectPending?: boolean,
  ): Promise<string>;
  deleteInvite(id: string): Promise<void>;
  lockOwners(): Promise<void>;
  findUserAccessForUpdate(
    id: string,
  ): Promise<{ role: string; disabled: boolean } | undefined>;
  hasOtherActiveOwner(excludeUserId: string): Promise<boolean>;
  updateUserAccess(
    id: string,
    role: WorkspaceRole,
    disabled: boolean,
  ): Promise<void>;
  deleteUserSessions(userId: string): Promise<void>;
}

// Call inside the caller's transaction, together with access checks and audit.
export async function createInvitation(
  session: Queryable,
  email: string,
  role: WorkspaceRole,
  inviter: string,
  rejectPending = false,
) {
  const orm = getDrizzle(session);
  const normalizedEmail = email.toLowerCase();
  const [invite] = await orm
    .insert(schema.adminInvites)
    .values({
      email: normalizedEmail,
      role,
      expiresAt: sql`now() + interval '7 days'`,
      inviter,
    })
    .onConflictDoUpdate({
      target: schema.adminInvites.email,
      setWhere: rejectPending ? sql`${schema.adminInvites.acceptedAt} IS NOT NULL OR ${schema.adminInvites.expiresAt} <= now()` : undefined,
      set: {
        id: sql`gen_random_uuid()`,
        role,
        expiresAt: sql`now() + interval '7 days'`,
        acceptedAt: null,
        inviter,
      },
    })
    .returning({ id: schema.adminInvites.id });

  if (!invite) throw conflict("A pending invitation already exists. Manage it in Team Access.");

  // A reissued invitation has a fresh ID, so older queued deliveries become no-ops.
  await orm.insert(schema.outboxJobs).values({
    type: "admin-invite-email",
    payload: { inviteId: invite.id },
  });
  return invite.id;
}

export function createDrizzleAdministratorsRepository(
  session: Queryable,
): AdministratorsRepository {
  const orm = getDrizzle(session);
  const { adminInvites, user, session: sessionTable } = schema;

  return {
    async listInvites() {
      return orm
        .select({
          id: adminInvites.id,
          email: adminInvites.email,
          role: adminInvites.role,
          expires_at: adminInvites.expiresAt,
          inviter: adminInvites.inviter,
          accepted_at: adminInvites.acceptedAt,
          created_at: adminInvites.createdAt,
        })
        .from(adminInvites)
        .orderBy(desc(adminInvites.createdAt));
    },

    async findInviteById(id) {
      const [row] = await orm
        .select({
          id: adminInvites.id,
          email: adminInvites.email,
          role: adminInvites.role,
        })
        .from(adminInvites)
        .where(eq(adminInvites.id, id))
        .limit(1);
      return row;
    },

    async listUsers() {
      return orm
        .select({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          disabled: user.disabled,
        })
        .from(user)
        .orderBy(
          sql`CASE ${user.role} WHEN 'office' THEN 0 WHEN 'owner' THEN 1 WHEN 'editor' THEN 2 ELSE 3 END`,
          asc(sql`lower(${user.email})`),
        );
    },

    async userExistsByEmail(email) {
      const rows = await orm
        .select({ id: user.id })
        .from(user)
        .where(eq(sql`lower(${user.email})`, email.toLowerCase()))
        .limit(1);
      return rows.length > 0;
    },

    async findExistingLowerEmails(lowerEmails) {
      if (lowerEmails.length === 0) return new Set();
      const rows = await orm
        .select({ email: sql<string>`lower(${user.email})` })
        .from(user)
        .where(inArray(sql`lower(${user.email})`, lowerEmails));
      return new Set(rows.map((r) => r.email));
    },

    async upsertInvitation(email, role, inviterId, rejectPending) {
      return createInvitation(session, email, role, inviterId, rejectPending);
    },

    async deleteInvite(id) {
      await orm.delete(adminInvites).where(eq(adminInvites.id, id));
    },

    async lockOwners() {
      await orm
        .select({ id: user.id })
        .from(user)
        .where(inArray(user.role, [OFFICE_ROLE, "owner"]))
        .for("update");
    },

    async findUserAccessForUpdate(id) {
      const [row] = await orm
        .select({ role: user.role, disabled: user.disabled })
        .from(user)
        .where(eq(user.id, id))
        .for("update");
      return row;
    },

    async hasOtherActiveOwner(excludeUserId) {
      const rows = await orm
        .select({ id: user.id })
        .from(user)
        .where(
          and(
            inArray(user.role, [OFFICE_ROLE, "owner"]),
            eq(user.disabled, false),
            ne(user.id, excludeUserId),
          ),
        )
        .limit(1);
      return rows.length > 0;
    },

    async updateUserAccess(id, role, disabled) {
      await orm.update(user).set({ role, disabled }).where(eq(user.id, id));
    },

    async deleteUserSessions(userId) {
      await orm.delete(sessionTable).where(eq(sessionTable.userId, userId));
    },
  };
}
