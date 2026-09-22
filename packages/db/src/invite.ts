import "dotenv/config";
import { z } from "zod";
import { createDatabase, audit } from "./index.js";
import { createInvitation } from "./invitations.js";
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
    await createInvitation(c, email, "owner", "bootstrap");
    await audit(c, "bootstrap", "invite-owner", email);
  });
  console.log(
    "Owner invitation created and email queued; sign in with that Google account within 7 days. The API worker must be running to deliver it.",
  );
} finally {
  await db.close();
}
