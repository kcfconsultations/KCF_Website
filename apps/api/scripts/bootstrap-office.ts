import "dotenv/config";
import { OFFICE_ROLE } from "@kcf/contracts";
import { z } from "zod";
import { createDatabase } from "../src/db/index.js";
import { resolveUnitOfWork } from "../src/uow.js";

const email = z
  .string()
  .trim()
  .email("Provide a valid KCF Office email address")
  .parse(process.argv[2] || process.env.KCF_OFFICE_EMAIL || process.env.OWNER_EMAIL)
  .toLowerCase();

const db = createDatabase(
  process.env.DATABASE_URL ||
    "postgresql://kcf:local-development-only@localhost:5432/kcf",
);

try {
  const uow = resolveUnitOfWork(db);
  const outcome = await uow.transaction(async (tx) => {
    const users = await tx.administrators.listUsers();
    const existingOffice = users.find((u) => u.role === OFFICE_ROLE);
    if (existingOffice && existingOffice.email.toLowerCase() !== email) {
      throw new Error(
        `A singleton KCF Office account already exists (${existingOffice.email}).`,
      );
    }

    const existingTarget = users.find((u) => u.email.toLowerCase() === email);
    if (existingTarget) {
      await tx.administrators.updateUserAccess(existingTarget.id, OFFICE_ROLE, false);
      await tx.recordAudit("bootstrap-office", "promote-office", existingTarget.id);
      return "promoted";
    }

    await tx.administrators.upsertInvitation(email, OFFICE_ROLE, "bootstrap-office");
    await tx.recordAudit("bootstrap-office", "invite-office", email);
    return "invited";
  });

  if (outcome === "promoted") {
    console.log(
      `Existing account ${email} promoted to singleton "${OFFICE_ROLE}" role.`,
    );
  } else {
    console.log(
      `Singleton "${OFFICE_ROLE}" invitation created for ${email} and queued for delivery. Sign in with that Google account within 7 days.`,
    );
  }
} finally {
  await db.close();
}
