import { z } from "zod";

export const DEFAULT_EVENT_SLUG = "recruitment-2026";

export const EVENT_DOMAINS = [
  "Marketing",
  "Operations",
  "Public & Corporate Relation",
  "Project & R&D",
  "Tech",
  "Creative",
  "Event Management",
] as const;

export const EVENT_DOMAIN_IDS = [
  "marketing",
  "operations",
  "pr",
  "project-rnd",
  "tech",
  "creative",
  "event-management",
] as const;

export const DOMAIN_ID_TO_NAME: Record<string, string> = {
  marketing: "Marketing",
  operations: "Operations",
  pr: "Public & Corporate Relation",
  "project-rnd": "Project & R&D",
  tech: "Tech",
  creative: "Creative",
  "event-management": "Event Management",
};

export const EVENT_YEARS_OF_STUDY = [
  "1st Year",
  "2nd Year",
  "3rd Year",
] as const;

export const EVENT_REGISTRATION_STATUSES = [
  "registered",
  "being_evaluated",
  "evaluated",
  "nominated",
  "invited",
] as const;

export type EventRegistrationStatus =
  (typeof EVENT_REGISTRATION_STATUSES)[number];

export const eventFieldDefinitionSchema = z.strictObject({
  key: z
    .string()
    .trim()
    .regex(/^[a-zA-Z][a-zA-Z0-9_]{1,48}$/),
  label: z.string().trim().min(1).max(120),
  type: z.enum(["text", "textarea", "drive_url", "select"]),
  required: z.boolean().default(false),
  placeholder: z.string().trim().max(160).default(""),
  hint: z.string().trim().max(240).default(""),
  maxLength: z.number().int().min(10).max(4000).default(1000),
  options: z.array(z.string().trim().min(1).max(100)).max(30).optional(),
});

export type EventFieldDefinition = z.infer<typeof eventFieldDefinitionSchema>;

/**
 * Default dynamic extra fields for the recruitment form.
 * Every field is text-based; files must be shared via Google Drive / HTTPS links.
 * Updating this array (or `event_campaigns.form_schema` in DB) adds, removes, or
 * toggles mandatory/optional fields without requiring any database schema migration.
 */
export const DEFAULT_EVENT_EXTRA_FIELDS: EventFieldDefinition[] = [
  {
    key: "branch",
    label: "Branch",
    type: "text",
    required: true,
    placeholder: "e.g. CSE, ECE, Law, BBA",
    hint: "Enter your branch or stream.",
    maxLength: 80,
  },
  {
    key: "experience",
    label: "Experience in chosen domain",
    type: "textarea",
    required: false,
    placeholder: "Past projects, society work, competitions, or self-learning...",
    hint: "Optional — share any prior work or leave blank if you're starting fresh.",
    maxLength: 1500,
  },
  {
    key: "expectations",
    label: "Expectations from KCF",
    type: "textarea",
    required: true,
    placeholder: "What do you want to learn, build, or contribute at KCF?",
    hint: "2–4 honest sentences beat a stiff cover letter.",
    maxLength: 1500,
  },
  {
    key: "driveLink",
    label: "Resume / Portfolio (Google Drive link)",
    type: "drive_url",
    required: false,
    placeholder: "https://drive.google.com/file/d/...",
    hint: "Optional — files must be shared via a public Google Drive link (Anyone with the link).",
    maxLength: 500,
  },
];

// Strip ASCII control characters (except \n/\t) and zero-width characters to harden against weird student pastes.
export function sanitizeEventText(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (
      (code <= 8) ||
      code === 11 ||
      code === 12 ||
      (code >= 14 && code <= 31) ||
      code === 127 ||
      (code >= 0x200b && code <= 0x200d) ||
      code === 0xfeff
    ) {
      continue;
    }
    out += raw[i];
  }
  return out
    .replace(/\r\n|\r/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

const safePlainText = (min: number, max: number, label: string) =>
  z
    .string()
    .transform(sanitizeEventText)
    .pipe(
      z
        .string()
        .min(min, `${label} must be at least ${min} characters`)
        .max(max, `${label} must be at most ${max} characters`),
    )
    .refine(
      (v) => !/<\s*script\b/i.test(v),
      `${label} contains disallowed markup`,
    );

export const rollNoSchema = z
  .string()
  .transform((v) => sanitizeEventText(v).replace(/\s+/g, "").toUpperCase())
  .pipe(
    z
      .string()
      .min(5, "Roll number must be at least 5 characters")
      .max(20, "Roll number must be at most 20 characters")
      .regex(
        /^[A-Z0-9/-]+$/,
        "Roll number can only contain letters, numbers, hyphens, or slashes",
      ),
  );

export const studentEmailSchema = z
  .string()
  .transform((v) => sanitizeEventText(v).toLowerCase())
  .pipe(
    z
      .string()
      .email("Enter a valid email address")
      .max(254)
      .regex(/^[\x21-\x7e]+$/, "Email must contain standard ASCII characters"),
  );

const ALLOWED_DRIVE_HOSTS = new Set([
  "drive.google.com",
  "docs.google.com",
  "sheets.google.com",
  "slides.google.com",
  "forms.gle",
]);

export function validateDriveUrl(raw: string): string | null {
  const cleaned = sanitizeEventText(raw);
  if (!cleaned) return "";
  let parsed: URL;
  try {
    parsed = new URL(cleaned);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_DRIVE_HOSTS.has(host)) return null;
  return parsed.href;
}

export const domainNameSchema = z
  .string()
  .transform((v) => {
    const cleaned = sanitizeEventText(v);
    return DOMAIN_ID_TO_NAME[cleaned.toLowerCase()] ?? cleaned;
  })
  .refine(
    (v) => (EVENT_DOMAINS as readonly string[]).includes(v),
    "Choose a valid recruitment domain",
  );

export const yearOfStudySchema = z
  .string()
  .transform(sanitizeEventText)
  .refine(
    (v) => (EVENT_YEARS_OF_STUDY as readonly string[]).includes(v),
    "Choose a valid year of study",
  );

export const KIIT_EMAIL_DOMAIN = "kiit.ac.in";

export function isKiitEmail(raw: string): boolean {
  const cleaned = sanitizeEventText(raw).toLowerCase();
  const parts = cleaned.split("@");
  if (parts.length !== 2) return false;
  const [localPart, domain] = parts;
  return Boolean(localPart && localPart.length > 0 && domain === KIIT_EMAIL_DOMAIN);
}

export function extractRollNoFromEmail(raw: string): string {
  const cleaned = sanitizeEventText(raw);
  const [localPart = ""] = cleaned.split("@");
  return localPart.trim().toUpperCase();
}

export const applicantRegistrationInputSchema = z.strictObject({
  fullName: safePlainText(2, 120, "Full name"),
  email: studentEmailSchema.refine(
    (v) => isKiitEmail(v),
    `Only @${KIIT_EMAIL_DOMAIN} email addresses are allowed`,
  ),
  yearOfStudy: yearOfStudySchema,
  domain: domainNameSchema,
  extraFields: z.record(z.string().max(60), z.string().max(4000)).default({}),
  website: z.string().max(200).default(""),
  turnstileToken: z.string().max(2048).default(""),
  requestId: z.string().uuid(),
});

export const baseRegistrationCoreSchema = z.strictObject({
  fullName: safePlainText(2, 120, "Full name"),
  rollNo: rollNoSchema,
  email: studentEmailSchema,
  yearOfStudy: yearOfStudySchema,
  domain: domainNameSchema,
  extraFields: z.record(z.string().max(60), z.string().max(4000)).default({}),
  website: z.string().max(200).default(""),
  turnstileToken: z.string().max(2048).default(""),
  requestId: z.string().uuid(),
});

export const walkInRegistrationSchema = z.strictObject({
  fullName: safePlainText(2, 120, "Full name"),
  rollNo: rollNoSchema,
  email: studentEmailSchema,
  yearOfStudy: yearOfStudySchema,
  domain: domainNameSchema,
  extraFields: z.record(z.string().max(60), z.string().max(4000)).default({}),
  markPresent: z.boolean().default(true),
  requestId: z.string().uuid(),
});

/**
 * Validates and normalizes `extraFields` against the campaign's active `formSchema`.
 * Rejects unknown keys, enforces required flags, and validates Google Drive links.
 */
export function validateExtraFields(
  rawExtra: Record<string, string>,
  schemaFields: readonly EventFieldDefinition[],
): { ok: true; data: Record<string, string> } | { ok: false; issues: { path: string[]; message: string }[] } {
  const allowed = new Map(schemaFields.map((f) => [f.key, f]));
  const issues: { path: string[]; message: string }[] = [];
  const cleaned: Record<string, string> = {};

  for (const key of Object.keys(rawExtra)) {
    if (!allowed.has(key)) {
      issues.push({ path: ["extraFields", key], message: `Unknown field "${key}"` });
    }
  }

  for (const field of schemaFields) {
    const rawVal = rawExtra[field.key] ?? "";
    const val = sanitizeEventText(rawVal);

    if (!val) {
      if (field.required) {
        issues.push({
          path: ["extraFields", field.key],
          message: `${field.label} is required`,
        });
      } else {
        cleaned[field.key] = "";
      }
      continue;
    }

    if (val.length > field.maxLength) {
      issues.push({
        path: ["extraFields", field.key],
        message: `${field.label} must be at most ${field.maxLength} characters`,
      });
      continue;
    }

    if (/<\s*script\b/i.test(val)) {
      issues.push({
        path: ["extraFields", field.key],
        message: `${field.label} contains disallowed markup`,
      });
      continue;
    }

    if (field.type === "drive_url") {
      const validUrl = validateDriveUrl(val);
      if (!validUrl) {
        issues.push({
          path: ["extraFields", field.key],
          message: `${field.label} must be a valid https://drive.google.com or https://docs.google.com link`,
        });
        continue;
      }
      cleaned[field.key] = validUrl;
    } else if (field.type === "select" && field.options?.length) {
      if (!field.options.includes(val)) {
        issues.push({
          path: ["extraFields", field.key],
          message: `Choose a valid option for ${field.label}`,
        });
        continue;
      }
      cleaned[field.key] = val;
    } else {
      cleaned[field.key] = val;
    }
  }

  return issues.length > 0 ? { ok: false, issues } : { ok: true, data: cleaned };
}

// Step 2: Proctor Evaluation Contracts
export const evaluationCriterionSchema = z.strictObject({
  name: safePlainText(1, 100, "Criterion name"),
  marks: z.number().int().min(0).max(100),
  maxMarks: z.number().int().min(1).max(100),
  comment: z.string().transform(sanitizeEventText).pipe(z.string().max(600)).default(""),
}).refine((c) => c.marks <= c.maxMarks, {
  message: "Marks given cannot exceed maximum marks",
  path: ["marks"],
});

export const proctorEvaluationInputSchema = z.strictObject({
  proctorName: safePlainText(2, 120, "Proctor name"),
  criteria: z.array(evaluationCriterionSchema).min(1, "Add at least one criterion").max(25),
  overallComment: z.string().transform(sanitizeEventText).pipe(z.string().max(2000)).default(""),
});

export type ProctorEvaluationInput = z.infer<typeof proctorEvaluationInputSchema>;

// Step 3: Nomination, CSV Import & Mass Invite Contracts
export const nominationToggleSchema = z.strictObject({
  nominated: z.boolean(),
});

export const nominationCsvImportSchema = z.strictObject({
  identifiers: z
    .array(z.string().transform(sanitizeEventText).pipe(z.string().min(1).max(254)))
    .min(1, "Provide at least one roll number or email")
    .max(500, "Import at most 500 rows per batch"),
  dryRun: z.boolean().default(true),
});

export const massInviteInputSchema = z.strictObject({
  subject: safePlainText(3, 180, "Email subject"),
  message: safePlainText(10, 4000, "Email message"),
  registrationIds: z.array(z.string().uuid()).min(1).max(500).optional(),
});

export type MassInviteInput = z.infer<typeof massInviteInputSchema>;
