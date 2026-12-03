import {
  applicantRegistrationInputSchema,
  DEFAULT_EVENT_SLUG,
  extractRollNoFromEmail,
  massInviteInputSchema,
  nominationCsvImportSchema,
  nominationToggleSchema,
  proctorEvaluationInputSchema,
  validateExtraFields,
  walkInRegistrationSchema,
} from "@kcf/contracts";
import type { VerifyChallenge } from "../../integrations/turnstile.js";
import { formatCsv } from "../../shared/csv.js";
import {
  conflict,
  forbidden,
  notFound,
  unprocessable,
} from "../../shared/errors.js";
import { generateQrToken, generateShortCode } from "../../shared/qr.js";
import { hashIp, rateLimit } from "../../shared/security.js";
import { resolveUnitOfWork, type StoreInput } from "../../uow.js";
import type { Actor } from "../auth/auth.types.js";
import { requireCmsAccess, requireOffice } from "../auth/authorization.js";
import type { AuthenticatedApplicant } from "./event-auth.service.js";
import type {
  EventCampaignRecord,
  EventEvaluationRecord,
  EventRegistrationRecord,
  RegistrationFilter,
} from "./events.repository.js";

function normalizeSlug(raw?: string): string {
  const cleaned = (raw || DEFAULT_EVENT_SLUG).trim().toLowerCase();
  if (!/^[a-z0-9-]{2,64}$/.test(cleaned)) {
    throw unprocessable("Invalid event slug");
  }
  return cleaned;
}

function summarizeEvaluations(evals: EventEvaluationRecord[]) {
  if (evals.length === 0) {
    return {
      evaluationCount: 0,
      averageMarks: null as number | null,
      averageMaxMarks: null as number | null,
      latestEvaluatedAt: null as Date | null,
    };
  }
  const sumMarks = evals.reduce((acc, e) => acc + e.totalMarks, 0);
  const sumMax = evals.reduce((acc, e) => acc + e.maxTotalMarks, 0);
  return {
    evaluationCount: evals.length,
    averageMarks: Number((sumMarks / evals.length).toFixed(2)),
    averageMaxMarks: Number((sumMax / evals.length).toFixed(2)),
    latestEvaluatedAt: evals[0]?.updatedAt ?? null,
  };
}

export async function getPublicEventConfig(
  store: StoreInput,
  slugInput?: string,
) {
  const uow = resolveUnitOfWork(store);
  const slug = normalizeSlug(slugInput);
  const campaign = await uow.events.findOrCreateCampaign(slug);
  return {
    slug: campaign.slug,
    title: campaign.title,
    registrationOpen: campaign.registrationOpen,
    formSchema: campaign.formSchema,
  };
}

function toApplicantReceipt(row: EventRegistrationRecord) {
  return {
    registrationId: row.id,
    shortCode: row.shortCode,
    qrToken: row.qrToken,
    fullName: row.fullName,
    rollNo: row.rollNo,
    email: row.email,
    yearOfStudy: row.yearOfStudy,
    domain: row.domain,
    status: row.status,
    createdAt: row.createdAt,
  };
}

export async function getApplicantEventState(
  store: StoreInput,
  slugInput: string,
  applicant: AuthenticatedApplicant,
) {
  const uow = resolveUnitOfWork(store);
  const slug = normalizeSlug(slugInput);
  const campaign = await uow.events.findOrCreateCampaign(slug);
  const rollNo = extractRollNoFromEmail(applicant.email);
  const existing = await uow.events.findRegistrationByEmailOrRoll(
    campaign.id,
    applicant.email,
    rollNo,
  );
  return {
    applicant: {
      email: applicant.email,
      name: applicant.name,
      avatarUrl: applicant.avatarUrl,
    },
    registration: existing ? toApplicantReceipt(existing) : null,
  };
}

export async function submitApplicantRegistration(
  store: StoreInput,
  slugInput: string,
  applicant: AuthenticatedApplicant,
  rawInput: unknown,
  ip: string,
  verify: VerifyChallenge,
) {
  const uow = resolveUnitOfWork(store);
  const slug = normalizeSlug(slugInput);
  const input = applicantRegistrationInputSchema.parse(rawInput);

  if (input.email.toLowerCase() !== applicant.email.toLowerCase()) {
    throw forbidden("Email must match your signed-in @kiit.ac.in account");
  }

  const verifiedEmail = applicant.email.toLowerCase();
  const rollNo = extractRollNoFromEmail(verifiedEmail);
  if (!rollNo) {
    throw unprocessable("Could not extract roll number from your KIIT email");
  }

  const ipHash = hashIp(ip);
  await rateLimit(uow.security, `event-reg:${slug}:${ipHash}`, 8, 3600);

  if (input.website) {
    throw unprocessable("Submission rejected");
  }

  const campaign = await uow.events.findOrCreateCampaign(slug);
  if (!campaign.registrationOpen) {
    throw unprocessable("Registration is currently closed for this event");
  }

  const extraCheck = validateExtraFields(input.extraFields, campaign.formSchema);
  if (!extraCheck.ok) {
    throw unprocessable(
      extraCheck.issues.map((i) => i.message).join("; "),
    );
  }

  // Idempotent retry check before Turnstile / insert (scoped to this applicant)
  const existingByReq = await uow.events.findByRequestId(input.requestId);
  if (
    existingByReq &&
    existingByReq.email.toLowerCase() === verifiedEmail
  ) {
    return toApplicantReceipt(existingByReq);
  }

  await verify(input.turnstileToken);

  const created = await uow.transaction(async (tx) => {
    const dup = await tx.events.findConflictByRollOrEmail(
      campaign.id,
      rollNo,
      verifiedEmail,
    );
    if (dup) {
      throw conflict(
        dup.field === "rollNo"
          ? "This roll number is already registered for this event"
          : "This email address is already registered for this event",
      );
    }

    const row = await tx.events.insertRegistration({
      campaignId: campaign.id,
      requestId: input.requestId,
      fullName: input.fullName,
      rollNo,
      email: verifiedEmail,
      yearOfStudy: input.yearOfStudy,
      domain: input.domain,
      extraFields: extraCheck.data,
      shortCode: generateShortCode(),
      qrToken: generateQrToken(),
      status: "registered",
      source: "online",
      checkedInAt: null,
      checkedInBy: null,
      ipHash,
    });

    await tx.enqueueJob("event-registration-email", {
      registrationId: row.id,
      campaignTitle: campaign.title,
    });

    return row;
  });

  return toApplicantReceipt(created);
}

export async function listStaffRegistrations(
  store: StoreInput,
  slugInput: string,
  filters: RegistrationFilter,
) {
  const uow = resolveUnitOfWork(store);
  const campaign = await uow.events.findOrCreateCampaign(
    normalizeSlug(slugInput),
  );
  const [items, counts] = await Promise.all([
    uow.events.listRegistrations(campaign.id, filters),
    uow.events.getCampaignCounts(campaign.id),
  ]);
  return {
    campaign: {
      slug: campaign.slug,
      title: campaign.title,
      registrationOpen: campaign.registrationOpen,
      formSchema: campaign.formSchema,
    },
    counts,
    items,
  };
}

export async function getStaffRegistrationDetail(
  store: StoreInput,
  id: string,
) {
  const uow = resolveUnitOfWork(store);
  const registration = await uow.events.findRegistrationById(id);
  if (!registration) throw notFound("Registration not found");
  const evaluations = await uow.events.listEvaluationsForRegistration(id);
  return {
    registration,
    evaluations,
    summary: summarizeEvaluations(evaluations),
  };
}

export async function lookupRegistrationByCode(
  store: StoreInput,
  slugInput: string,
  code: string,
) {
  const uow = resolveUnitOfWork(store);
  const campaign = await uow.events.findOrCreateCampaign(
    normalizeSlug(slugInput),
  );
  const registration = await uow.events.findRegistrationByCode(
    campaign.id,
    code,
  );
  if (!registration) {
    throw notFound("No registered student matched that QR code, short code, or roll number");
  }
  const evaluations = await uow.events.listEvaluationsForRegistration(
    registration.id,
  );
  return {
    registration,
    evaluations,
    summary: summarizeEvaluations(evaluations),
  };
}

export async function checkInRegistration(
  store: StoreInput,
  actor: Actor,
  id: string,
) {
  const uow = resolveUnitOfWork(store);
  return uow.transaction(async (tx) => {
    const before = await tx.events.findRegistrationById(id);
    if (!before) throw notFound("Registration not found");
    const updated = await tx.events.markCheckedIn(id, actor.id);
    await tx.recordAudit(
      actor.id,
      "event-check-in",
      id,
      { status: before.status, checkedInAt: before.checkedInAt },
      { status: updated?.status, checkedInAt: updated?.checkedInAt },
      actor.ipHash,
    );
    return updated!;
  });
}

export async function createWalkInRegistration(
  store: StoreInput,
  actor: Actor,
  slugInput: string,
  rawInput: unknown,
) {
  const uow = resolveUnitOfWork(store);
  const campaign = await uow.events.findOrCreateCampaign(
    normalizeSlug(slugInput),
  );
  const input = walkInRegistrationSchema.parse(rawInput);

  const extraCheck = validateExtraFields(input.extraFields, campaign.formSchema);
  if (!extraCheck.ok) {
    throw unprocessable(
      extraCheck.issues.map((i) => i.message).join("; "),
    );
  }

  const existingByReq = await uow.events.findByRequestId(input.requestId);
  if (existingByReq) return existingByReq;

  return uow.transaction(async (tx) => {
    const dup = await tx.events.findConflictByRollOrEmail(
      campaign.id,
      input.rollNo,
      input.email,
    );
    if (dup) {
      throw conflict(
        dup.field === "rollNo"
          ? "This roll number is already registered for this event"
          : "This email address is already registered for this event",
      );
    }

    const row = await tx.events.insertRegistration({
      campaignId: campaign.id,
      requestId: input.requestId,
      fullName: input.fullName,
      rollNo: input.rollNo,
      email: input.email,
      yearOfStudy: input.yearOfStudy,
      domain: input.domain,
      extraFields: extraCheck.data,
      shortCode: generateShortCode(),
      qrToken: generateQrToken(),
      status: input.markPresent ? "being_evaluated" : "registered",
      source: "walk_in",
      checkedInAt: input.markPresent ? new Date() : null,
      checkedInBy: input.markPresent ? actor.id : null,
      ipHash: actor.ipHash ?? null,
    });

    await tx.enqueueJob("event-registration-email", {
      registrationId: row.id,
      campaignTitle: campaign.title,
    });

    await tx.recordAudit(
      actor.id,
      "event-walk-in-register",
      row.id,
      null,
      { rollNo: row.rollNo, domain: row.domain, status: row.status },
      actor.ipHash,
    );

    return row;
  });
}

// Step 2: Proctor Terminal
export async function listProctorQueue(
  store: StoreInput,
  slugInput: string,
  filters: RegistrationFilter & { includeEvaluated?: boolean },
) {
  const uow = resolveUnitOfWork(store);
  const campaign = await uow.events.findOrCreateCampaign(
    normalizeSlug(slugInput),
  );
  const statuses = filters.includeEvaluated
    ? ["being_evaluated", "evaluated", "nominated", "invited"]
    : ["being_evaluated"];

  const items = await uow.events.listRegistrations(campaign.id, {
    domain: filters.domain,
    yearOfStudy: filters.yearOfStudy,
    q: filters.q,
    statuses,
  });

  const evals = await uow.events.listEvaluationsByRegistrationIds(
    items.map((i) => i.id),
  );
  const byReg = new Map<string, EventEvaluationRecord[]>();
  for (const ev of evals) {
    const list = byReg.get(ev.registrationId) ?? [];
    list.push(ev);
    byReg.set(ev.registrationId, list);
  }

  return {
    items: items.map((reg) => {
      const regEvals = byReg.get(reg.id) ?? [];
      return {
        ...reg,
        ...summarizeEvaluations(regEvals),
      };
    }),
  };
}

export async function submitProctorEvaluation(
  store: StoreInput,
  actor: Actor,
  registrationId: string,
  rawInput: unknown,
) {
  const uow = resolveUnitOfWork(store);
  const input = proctorEvaluationInputSchema.parse(rawInput);

  // Recompute totals strictly on the server
  const totalMarks = input.criteria.reduce((sum, c) => sum + c.marks, 0);
  const maxTotalMarks = input.criteria.reduce((sum, c) => sum + c.maxMarks, 0);

  return uow.transaction(async (tx) => {
    const reg = await tx.events.findRegistrationById(registrationId);
    if (!reg) throw notFound("Registration not found");

    const evaluation = await tx.events.upsertEvaluation({
      registrationId,
      proctorUserId: actor.id,
      proctorName: input.proctorName,
      criteria: input.criteria,
      totalMarks,
      maxTotalMarks,
      overallComment: input.overallComment,
    });

    await tx.events.markEvaluatedIfBeingEvaluated(registrationId);

    await tx.recordAudit(
      actor.id,
      "event-proctor-evaluate",
      registrationId,
      null,
      {
        evaluationId: evaluation.id,
        proctorName: evaluation.proctorName,
        totalMarks,
        maxTotalMarks,
      },
      actor.ipHash,
    );

    return evaluation;
  });
}

// Step 3: Nominations, CSV Import & Mass Invite (Leads: owner/editor only)
export async function listLeadsNominations(
  store: StoreInput,
  actor: Actor,
  slugInput: string,
  filters: RegistrationFilter,
) {
  requireCmsAccess(actor);
  const uow = resolveUnitOfWork(store);
  const campaign = await uow.events.findOrCreateCampaign(
    normalizeSlug(slugInput),
  );
  const regs = await uow.events.listRegistrations(campaign.id, filters);
  const evals = await uow.events.listEvaluationsByRegistrationIds(
    regs.map((r) => r.id),
  );
  const byReg = new Map<string, EventEvaluationRecord[]>();
  for (const ev of evals) {
    const list = byReg.get(ev.registrationId) ?? [];
    list.push(ev);
    byReg.set(ev.registrationId, list);
  }

  const enriched = regs.map((reg) => {
    const regEvals = byReg.get(reg.id) ?? [];
    return {
      ...reg,
      evaluations: regEvals,
      ...summarizeEvaluations(regEvals),
    };
  });

  // Sort highest average marks first, then most recently created
  enriched.sort((a, b) => {
    const am = a.averageMarks ?? -1;
    const bm = b.averageMarks ?? -1;
    if (bm !== am) return bm - am;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  return { items: enriched };
}

export async function toggleNomination(
  store: StoreInput,
  actor: Actor,
  registrationId: string,
  rawInput: unknown,
) {
  requireCmsAccess(actor);
  const { nominated } = nominationToggleSchema.parse(rawInput);
  const uow = resolveUnitOfWork(store);

  return uow.transaction(async (tx) => {
    const before = await tx.events.findRegistrationById(registrationId);
    if (!before) throw notFound("Registration not found");
    const updated = await tx.events.setNomination(
      registrationId,
      nominated,
      actor.id,
    );
    await tx.recordAudit(
      actor.id,
      nominated ? "event-nominate" : "event-unnominate",
      registrationId,
      { status: before.status },
      { status: updated?.status },
      actor.ipHash,
    );
    return updated!;
  });
}

export async function importNominationsCsv(
  store: StoreInput,
  actor: Actor,
  slugInput: string,
  rawInput: unknown,
) {
  requireCmsAccess(actor);
  const input = nominationCsvImportSchema.parse(rawInput);
  const uow = resolveUnitOfWork(store);
  const campaign = await uow.events.findOrCreateCampaign(
    normalizeSlug(slugInput),
  );

  const uniqueIds = Array.from(
    new Set(input.identifiers.map((v) => v.trim()).filter(Boolean)),
  );
  const found = await uow.events.findByIdentifiers(campaign.id, uniqueIds);

  const matchLookup = new Map<string, EventRegistrationRecord>();
  for (const r of found) {
    matchLookup.set(r.rollNo.toLowerCase(), r);
    matchLookup.set(r.email.toLowerCase(), r);
    matchLookup.set(r.shortCode.toLowerCase(), r);
  }

  const matchedMap = new Map<string, EventRegistrationRecord>();
  const unmatched: string[] = [];

  for (const token of uniqueIds) {
    const reg = matchLookup.get(token.toLowerCase());
    if (reg) {
      matchedMap.set(reg.id, reg);
    } else {
      unmatched.push(token);
    }
  }

  const matched = Array.from(matchedMap.values());
  const alreadyNominated = matched.filter(
    (r) => r.status === "nominated" || r.status === "invited",
  );
  const toNominate = matched.filter(
    (r) => r.status !== "nominated" && r.status !== "invited",
  );

  if (input.dryRun) {
    return {
      dryRun: true,
      matchedCount: matched.length,
      toNominateCount: toNominate.length,
      alreadyNominatedCount: alreadyNominated.length,
      unmatched,
      preview: matched.map((r) => ({
        id: r.id,
        fullName: r.fullName,
        rollNo: r.rollNo,
        email: r.email,
        domain: r.domain,
        status: r.status,
      })),
    };
  }

  const nominatedCount = await uow.transaction(async (tx) => {
    const count = await tx.events.bulkNominate(
      toNominate.map((r) => r.id),
      actor.id,
    );
    await tx.recordAudit(
      actor.id,
      "event-nominations-import",
      campaign.id,
      null,
      {
        matchedCount: matched.length,
        newlyNominated: count,
        unmatchedCount: unmatched.length,
      },
      actor.ipHash,
    );
    return count;
  });

  return {
    dryRun: false,
    matchedCount: matched.length,
    newlyNominatedCount: nominatedCount,
    alreadyNominatedCount: alreadyNominated.length,
    unmatched,
  };
}

export async function sendMassNominationInvites(
  store: StoreInput,
  actor: Actor,
  slugInput: string,
  rawInput: unknown,
) {
  requireCmsAccess(actor);
  const input = massInviteInputSchema.parse(rawInput);
  const uow = resolveUnitOfWork(store);
  const campaign = await uow.events.findOrCreateCampaign(
    normalizeSlug(slugInput),
  );

  return uow.transaction(async (tx) => {
    const recipients = await tx.events.listUninvitedNominated(
      campaign.id,
      input.registrationIds,
    );

    for (const reg of recipients) {
      await tx.enqueueJob("event-nomination-invite-email", {
        registrationId: reg.id,
        campaignTitle: campaign.title,
        subject: input.subject,
        message: input.message,
      });
      await tx.events.markInviteQueued(reg.id);
    }

    await tx.recordAudit(
      actor.id,
      "event-mass-invite",
      campaign.id,
      null,
      { queuedCount: recipients.length, subject: input.subject },
      actor.ipHash,
    );

    return {
      queuedCount: recipients.length,
      recipients: recipients.map((r) => ({
        id: r.id,
        fullName: r.fullName,
        rollNo: r.rollNo,
        email: r.email,
        domain: r.domain,
      })),
    };
  });
}

// Universal CSV Exports for every phase
function registrationCsvRows(
  campaign: EventCampaignRecord,
  rows: EventRegistrationRecord[],
) {
  const extraKeys = campaign.formSchema.map((f) => f.key);
  const headers = [
    "short_code",
    "full_name",
    "roll_no",
    "email",
    "year_of_study",
    "domain",
    "status",
    "source",
    "checked_in_at",
    "nominated_at",
    "invite_sent_at",
    "created_at",
    ...extraKeys,
  ];
  const body = rows.map((r) => [
    r.shortCode,
    r.fullName,
    r.rollNo,
    r.email,
    r.yearOfStudy,
    r.domain,
    r.status,
    r.source,
    r.checkedInAt?.toISOString() ?? "",
    r.nominatedAt?.toISOString() ?? "",
    r.inviteSentAt?.toISOString() ?? "",
    r.createdAt.toISOString(),
    ...extraKeys.map((k) => r.extraFields[k] ?? ""),
  ]);
  return formatCsv(headers, body);
}

export async function exportEventCsv(
  store: StoreInput,
  actor: Actor,
  slugInput: string,
  stage: "registrations" | "attendance" | "evaluations" | "nominations",
  filters: RegistrationFilter,
) {
  if (stage === "nominations") {
    requireCmsAccess(actor);
  }
  const uow = resolveUnitOfWork(store);
  const campaign = await uow.events.findOrCreateCampaign(
    normalizeSlug(slugInput),
  );

  if (stage === "evaluations") {
    const rows = await uow.events.listEvaluationsForCampaign(
      campaign.id,
      filters,
    );
    await uow.recordAudit(
      actor.id,
      "event-export-evaluations",
      campaign.id,
      null,
      { count: rows.length },
      actor.ipHash,
    );
    const headers = [
      "short_code",
      "full_name",
      "roll_no",
      "email",
      "year_of_study",
      "domain",
      "status",
      "proctor_name",
      "total_marks",
      "max_total_marks",
      "overall_comment",
      "criteria_breakdown",
      "evaluated_at",
    ];
    return formatCsv(
      headers,
      rows.map(({ evaluation, registration }) => [
        registration.shortCode,
        registration.fullName,
        registration.rollNo,
        registration.email,
        registration.yearOfStudy,
        registration.domain,
        registration.status,
        evaluation.proctorName,
        evaluation.totalMarks,
        evaluation.maxTotalMarks,
        evaluation.overallComment,
        evaluation.criteria
          .map(
            (c) =>
              `${c.name}: ${c.marks}/${c.maxMarks}${c.comment ? ` (${c.comment})` : ""}`,
          )
          .join(" | "),
        evaluation.updatedAt.toISOString(),
      ]),
    );
  }

  const stageFilter: RegistrationFilter =
    stage === "attendance"
      ? {
          ...filters,
          statuses: ["being_evaluated", "evaluated", "nominated", "invited"],
        }
      : stage === "nominations"
        ? { ...filters, statuses: ["nominated", "invited"] }
        : filters;

  const rows = await uow.events.listRegistrations(campaign.id, stageFilter);
  await uow.recordAudit(
    actor.id,
    `event-export-${stage}`,
    campaign.id,
    null,
    { count: rows.length },
    actor.ipHash,
  );
  return registrationCsvRows(campaign, rows);
}

export async function deleteStaffRegistration(
  store: StoreInput,
  actor: Actor,
  slugInput: string,
  registrationId: string,
) {
  requireOffice(actor);
  const uow = resolveUnitOfWork(store);
  const slug = normalizeSlug(slugInput);

  return uow.transaction(async (tx) => {
    const campaign = await tx.events.findCampaignBySlug(slug);
    if (!campaign) {
      throw notFound("Event campaign not found");
    }

    const deleted = await tx.events.deleteRegistrationById(
      campaign.id,
      registrationId,
    );
    if (!deleted) {
      throw notFound("Registration not found");
    }

    await tx.recordAudit(
      actor.id,
      "event-delete-registration",
      deleted.id,
      deleted,
      null,
      actor.ipHash,
    );

    return {
      deletedId: deleted.id,
      shortCode: deleted.shortCode,
      rollNo: deleted.rollNo,
      fullName: deleted.fullName,
    };
  });
}
