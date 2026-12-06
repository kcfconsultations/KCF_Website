import { z } from "zod";
import { inquiryInput } from "@kcf/contracts";
import type { VerifyChallenge } from "../../integrations/turnstile.js";
import { formatCsv } from "../../shared/csv.js";
import { notFound, unprocessable } from "../../shared/errors.js";
import { hashIp, rateLimit } from "../../shared/security.js";
import { resolveUnitOfWork, type StoreInput } from "../../uow.js";
import type { Actor } from "../auth/auth.types.js";
import { requireOwner } from "../auth/authorization.js";

const updateStatusSchema = z.strictObject({
  status: z.enum(["new", "read", "archived"]),
});

const EXPORT_HEADERS = [
  "name",
  "email",
  "organization",
  "audience",
  "message",
  "status",
  "created_at",
] as const;

export async function submitPublicInquiry(
  store: StoreInput,
  rawInput: unknown,
  ip: string,
  verify: VerifyChallenge,
) {
  const uow = resolveUnitOfWork(store);
  const input = inquiryInput.parse(rawInput);
  const ipHash = hashIp(ip);
  await rateLimit(
    uow.security,
    `inquiry:${ipHash}`,
    5,
    3600,
    "Too many inquiries submitted from your network. Please try again in an hour.",
  );
  if (input.website) {
    throw unprocessable("Submission rejected");
  }
  const settings = await uow.content.getPublishedSingleton<{
    audiences: string[];
    confirmation: string;
  }>("connect-page");
  if (!settings?.audiences.includes(input.audience)) {
    throw unprocessable("Choose a valid inquiry audience");
  }
  await verify(input.turnstileToken);
  await uow.transaction(async (tx) => {
    const inserted = await tx.inquiries.insertDeduplicated({
      requestId: input.requestId,
      name: input.name,
      email: input.email.toLowerCase(),
      organization: input.organization,
      audience: input.audience,
      message: input.message,
      source: input.source,
      ipHash,
    });
    if (inserted) {
      await tx.enqueueJob("inquiry-email", {
        inquiryId: inserted.id,
        target: "admin",
      });
      await tx.enqueueJob("inquiry-email", {
        inquiryId: inserted.id,
        target: "visitor",
      });
    }
  });
  return { message: settings.confirmation };
}

export async function listAdminInquiries(store: StoreInput, offset: number) {
  return resolveUnitOfWork(store).inquiries.listRecent(offset);
}

export async function exportInquiriesCsv(store: StoreInput, actor: Actor) {
  const uow = resolveUnitOfWork(store);
  const rows = await uow.inquiries.listAllForExport();
  await uow.recordAudit(
    actor.id,
    "export-inquiries",
    "inquiries",
    null,
    { count: rows.length },
    actor.ipHash,
  );
  return formatCsv(
    EXPORT_HEADERS,
    rows.map((r) => [
      r.name,
      r.email,
      r.organization,
      r.audience,
      r.message,
      r.status,
      r.created_at,
    ]),
  );
}

export async function updateInquiryStatus(
  store: StoreInput,
  actor: Actor,
  id: string,
  rawInput: unknown,
) {
  const { status } = updateStatusSchema.parse(rawInput);
  const uow = resolveUnitOfWork(store);
  return uow.transaction(async (tx) => {
    const before = await tx.inquiries.findStatusForUpdate(id);
    if (!before) throw notFound("Inquiry not found");
    await tx.inquiries.updateStatus(id, status);
    await tx.recordAudit(
      actor.id,
      "inquiry-status",
      id,
      before,
      { status },
      actor.ipHash,
    );
    return { id, status };
  });
}

export async function deleteInquiry(
  store: StoreInput,
  actor: Actor,
  id: string,
) {
  requireOwner(actor);
  const uow = resolveUnitOfWork(store);
  await uow.transaction(async (tx) => {
    await tx.inquiries.deleteInquiryAndJobs(id);
    await tx.recordAudit(
      actor.id,
      "delete-inquiry",
      id,
      null,
      null,
      actor.ipHash,
    );
  });
}
