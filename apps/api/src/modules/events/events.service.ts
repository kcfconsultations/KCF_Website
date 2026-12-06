import {
  applicantRegistrationInputSchema,
  DEFAULT_EVENT_SLUG,
  eventFeedbackInputSchema,
  extractRollNoFromEmail,
  isValidRollNo,
  massInviteInputSchema,
  nominationToggleSchema,
  proctorEvaluationInputSchema,
  validateExtraFields,
  walkInRegistrationSchema,
} from "@kcf/contracts";
import type { VerifyChallenge } from "../../integrations/turnstile.js";
import { formatCsv } from "../../shared/csv.js";
import { formatXlsxWorkbook } from "../../shared/xlsx.js";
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

function toApplicantReceipt(
  row: EventRegistrationRecord,
  feedback?: { rating: number; comment: string; updatedAt: Date } | null,
) {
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
    feedback: feedback
      ? {
          rating: feedback.rating,
          comment: feedback.comment,
          updatedAt: feedback.updatedAt,
        }
      : null,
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
  const existingFeedback = existing
    ? await uow.events.findFeedbackByRegistrationId(existing.id)
    : undefined;
  return {
    applicant: {
      email: applicant.email,
      name: applicant.name,
      avatarUrl: applicant.avatarUrl,
    },
    registration: existing
      ? toApplicantReceipt(existing, existingFeedback ?? null)
      : null,
  };
}

export async function submitApplicantFeedback(
  store: StoreInput,
  slugInput: string,
  applicant: AuthenticatedApplicant,
  rawInput: unknown,
) {
  const uow = resolveUnitOfWork(store);
  const slug = normalizeSlug(slugInput);
  const input = eventFeedbackInputSchema.parse(rawInput);
  const verifiedEmail = applicant.email.toLowerCase();

  await rateLimit(
    uow.security,
    `event-feedback:${slug}:${verifiedEmail}`,
    10,
    3600,
    "Too many feedback updates from this account. Please try again later.",
  );

  const campaign = await uow.events.findOrCreateCampaign(slug);
  const rollNo = extractRollNoFromEmail(verifiedEmail);
  const registration = await uow.events.findRegistrationByEmailOrRoll(
    campaign.id,
    verifiedEmail,
    rollNo,
  );
  if (!registration) {
    throw notFound("Complete registration before submitting feedback");
  }

  const saved = await uow.events.upsertFeedback({
    campaignId: campaign.id,
    registrationId: registration.id,
    rating: input.rating,
    comment: input.comment,
  });

  return {
    rating: saved.rating,
    comment: saved.comment,
    updatedAt: saved.updatedAt,
  };
}

export async function listAdminEventFeedback(
  store: StoreInput,
  actor: Actor,
  slugInput: string,
) {
  requireCmsAccess(actor);
  const uow = resolveUnitOfWork(store);
  const campaign = await uow.events.findOrCreateCampaign(
    normalizeSlug(slugInput),
  );
  const items = await uow.events.listFeedbackForCampaign(campaign.id);
  const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  for (const item of items) {
    sum += item.rating;
    if (item.rating >= 1 && item.rating <= 5) {
      distribution[item.rating] = (distribution[item.rating] ?? 0) + 1;
    }
  }
  const total = items.length;
  const averageRating = total > 0 ? Math.round((sum / total) * 100) / 100 : 0;

  return {
    summary: {
      total,
      averageRating,
      distribution,
    },
    items,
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
  if (!rollNo || !isValidRollNo(rollNo)) {
    throw unprocessable(
      "Your @kiit.ac.in email must start with a valid 5 to 11 digit roll number",
    );
  }

  const ipHash = hashIp(ip);
  await rateLimit(
    uow.security,
    `event-reg-acct:${slug}:${verifiedEmail}`,
    5,
    3600,
    "Too many submission attempts from this @kiit.ac.in account. Please wait an hour or check if you are already registered.",
  );
  await rateLimit(
    uow.security,
    `event-reg:${slug}:${ipHash}`,
    120,
    3600,
    "Too many registrations from this network right now. Please switch to mobile data or try again in an hour.",
  );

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

export async function sendMassNominationInvites(
  store: StoreInput,
  actor: Actor,
  slugInput: string,
  rawInput: unknown,
) {
  requireOffice(actor);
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

const SHEET_1_STATUSES = new Set(["registered", "being_evaluated"]);

export async function exportEventWorkbook(
  store: StoreInput,
  actor: Actor,
  slugInput: string,
  stage: "registrations" | "attendance" | "evaluations" | "nominations",
  filters: RegistrationFilter,
): Promise<Uint8Array> {
  if (stage === "nominations") {
    requireCmsAccess(actor);
  }
  const uow = resolveUnitOfWork(store);
  const campaign = await uow.events.findOrCreateCampaign(
    normalizeSlug(slugInput),
  );

  const stageFilter: RegistrationFilter =
    stage === "attendance"
      ? {
          ...filters,
          statuses: ["being_evaluated", "evaluated", "nominated", "invited"],
        }
      : stage === "nominations"
        ? { ...filters, statuses: ["nominated", "invited"] }
        : filters;

  const [rows, evalRows] = await Promise.all([
    uow.events.listRegistrations(campaign.id, stageFilter),
    uow.events.listEvaluationsForCampaign(campaign.id, filters),
  ]);

  const evalsByRegId = new Map<string, EventEvaluationRecord[]>();
  for (const { evaluation, registration } of evalRows) {
    const list = evalsByRegId.get(registration.id) || [];
    list.push(evaluation);
    evalsByRegId.set(registration.id, list);
  }

  const sheet1Rows = rows.filter((r) => SHEET_1_STATUSES.has(r.status));
  const sheet2Rows = rows.filter((r) => !SHEET_1_STATUSES.has(r.status));

  const extraFields = campaign.formSchema;
  const extraHeaders = extraFields.map((f) => f.label || f.key);

  // Sheet 1: Registered & Being Evaluated
  const sheet1Headers = [
    "Short Code",
    "Full Name",
    "Roll No.",
    "Email",
    "Year of Study",
    "Domain",
    "Status",
    "Source",
    "Checked In At",
    "Registered At",
    ...extraHeaders,
  ];

  const sheet1Body = sheet1Rows.map((r) => [
    r.shortCode,
    r.fullName,
    r.rollNo,
    r.email,
    r.yearOfStudy,
    r.domain,
    r.status,
    r.source,
    r.checkedInAt?.toISOString() ?? "",
    r.createdAt.toISOString(),
    ...extraFields.map((f) => r.extraFields[f.key] ?? ""),
  ]);

  // Sheet 2: Evaluated, Nominated & Invited — collect union of all unique criteria names
  const criterionMap = new Map<string, string>(); // lowercase key -> display name
  for (const r of sheet2Rows) {
    const evs = evalsByRegId.get(r.id) || [];
    for (const ev of evs) {
      for (const c of ev.criteria) {
        const cleanName = c.name.trim();
        if (!cleanName) continue;
        const normKey = cleanName.toLowerCase();
        if (!criterionMap.has(normKey)) {
          criterionMap.set(normKey, cleanName);
        }
      }
    }
  }

  const uniqueCriteria = Array.from(criterionMap.entries()).sort((a, b) =>
    a[1].localeCompare(b[1]),
  );

  const sheet2Headers = [
    "Short Code",
    "Full Name",
    "Roll No.",
    "Email",
    "Year of Study",
    "Domain",
    "Status",
    "Source",
    "Checked In At",
    "Nominated At",
    "Invite Sent At",
    "Registered At",
    ...extraHeaders,
    "Evaluations Count",
    "Avg Marks",
    "Avg Max Marks",
    "Avg %",
    "Proctors",
    "Overall Comments",
    ...uniqueCriteria.map(([, label]) => `Criterion: ${label}`),
    "Criteria Breakdown",
  ];

  const sheet2Body = sheet2Rows.map((r) => {
    const evs = evalsByRegId.get(r.id) || [];
    const summary = summarizeEvaluations(evs);
    const avgPct =
      summary.averageMarks !== null &&
      summary.averageMaxMarks &&
      summary.averageMaxMarks > 0
        ? Number(
            ((summary.averageMarks / summary.averageMaxMarks) * 100).toFixed(1),
          )
        : "";

    const proctors = Array.from(
      new Set(evs.map((e) => e.proctorName).filter(Boolean)),
    ).join(", ");

    const overallComments = evs
      .filter((e) => e.overallComment?.trim())
      .map((e) => `${e.proctorName}: ${e.overallComment.trim()}`)
      .join(" | ");

    // Build per-criterion cells for this student (handles different criteria across students & multi-proctor averages)
    const perCriterionCells = uniqueCriteria.map(([normKey]) => {
      const matches = evs.flatMap((e) =>
        e.criteria
          .filter((c) => c.name.trim().toLowerCase() === normKey)
          .map((c) => ({ ...c, proctor: e.proctorName })),
      );
      if (matches.length === 0) return "—";
      if (matches.length === 1) {
        const m = matches[0];
        return `${m.marks}/${m.maxMarks}${m.comment ? ` (${m.comment})` : ""}`;
      }
      const avgM = Number(
        (
          matches.reduce((s, m) => s + m.marks, 0) / matches.length
        ).toFixed(2),
      );
      const avgMax = Number(
        (
          matches.reduce((s, m) => s + m.maxMarks, 0) / matches.length
        ).toFixed(2),
      );
      const notes = matches
        .filter((m) => m.comment?.trim())
        .map((m) => `${m.proctor}: ${m.comment.trim()}`)
        .join("; ");
      return `${avgM}/${avgMax}${notes ? ` (${notes})` : ""}`;
    });

    const fullBreakdown = evs
      .map((e) => {
        const items = e.criteria
          .map(
            (c) =>
              `${c.name}: ${c.marks}/${c.maxMarks}${c.comment ? ` (${c.comment})` : ""}`,
          )
          .join(" | ");
        return `${e.proctorName} [${e.totalMarks}/${e.maxTotalMarks}]: ${items}`;
      })
      .join(" ; ");

    return [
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
      ...extraFields.map((f) => r.extraFields[f.key] ?? ""),
      summary.evaluationCount,
      summary.averageMarks ?? "",
      summary.averageMaxMarks ?? "",
      avgPct,
      proctors,
      overallComments,
      ...perCriterionCells,
      fullBreakdown,
    ];
  });

  await uow.recordAudit(
    actor.id,
    `event-export-${stage}-xlsx`,
    campaign.id,
    null,
    {
      registeredAndQueueCount: sheet1Rows.length,
      evaluatedAndSelectedCount: sheet2Rows.length,
      uniqueCriteriaCount: uniqueCriteria.length,
    },
    actor.ipHash,
  );

  return formatXlsxWorkbook([
    {
      name: "Registered & Queue",
      headers: sheet1Headers,
      rows: sheet1Body,
    },
    {
      name: "Evaluated & Selected",
      headers: sheet2Headers,
      rows: sheet2Body,
    },
  ]);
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
