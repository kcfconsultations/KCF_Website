import "dotenv/config";
import { z } from "zod";
import { createDatabase } from "../src/db/index.js";
import { resolveUnitOfWork } from "../src/uow.js";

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
  const uow = resolveUnitOfWork(db);
  await uow.transaction(async (tx) => {
    const users = await tx.administrators.listUsers();
    if (users.some((u) => u.role === "owner")) {
      throw new Error(
        "An owner already exists; use the administrator invitation screen.",
      );
    }
    await tx.administrators.upsertInvitation(email, "owner", "bootstrap");
    await tx.recordAudit("bootstrap", "invite-owner", email);
  });
  console.log(
    "Owner invitation created and email queued; sign in with that Google account within 7 days. The API worker must be running to deliver it.",
  );
} finally {
  await db.close();
}
