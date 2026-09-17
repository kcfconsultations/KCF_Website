import "dotenv/config";
import { z } from "zod";
import { createDatabase, audit } from "./index.js";
const email = z
  .string()
  .email()
  .parse(process.argv[2] || process.env.OWNER_EMAIL)
  .toLowerCase();
const db = createDatabase(
  process.env.DATABASE_URL ||
    "postgresql://kcf:local-development-only@localhost:5432/kcf",
);
try {
  await db.transaction(async (c) => {
    const existing = await c.query(
      "SELECT id FROM \"user\" WHERE role='owner'",
    );
    if (existing.rows.length)
      throw new Error(
        "An owner already exists; use the administrator invitation screen.",
      );
    await c.query(
      "INSERT INTO admin_invites(email,role,expires_at,inviter) VALUES($1,'owner',now()+interval '7 days','bootstrap') ON CONFLICT(email) DO UPDATE SET role='owner',expires_at=excluded.expires_at,accepted_at=NULL",
      [email],
    );
    await audit(c, "bootstrap", "invite-owner", email);
  });
  console.log(
    "Owner invitation created; sign in with that Google account within 7 days.",
  );
} finally {
  await db.close();
}
