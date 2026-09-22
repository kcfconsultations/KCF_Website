import { enqueue, type Queryable } from "./index.js";

// Call inside the caller's transaction, together with access checks and audit.
export async function createInvitation(
  db: Queryable,
  email: string,
  role: "owner" | "editor",
  inviter: string,
) {
  const invite = (
    await db.query(
      "INSERT INTO admin_invites(email,role,expires_at,inviter) VALUES($1,$2,now()+interval '7 days',$3) ON CONFLICT(email) DO UPDATE SET id=gen_random_uuid(),role=excluded.role,expires_at=excluded.expires_at,accepted_at=NULL,inviter=excluded.inviter RETURNING id",
      [email.toLowerCase(), role, inviter],
    )
  ).rows[0];
  // A reissued invitation has a fresh ID, so older queued deliveries become no-ops.
  await enqueue(db, "admin-invite-email", { inviteId: invite.id });
  return invite.id as string;
}
