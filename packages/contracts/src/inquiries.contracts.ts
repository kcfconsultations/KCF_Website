import { z } from "zod";
import {
  containsDisallowedMarkup,
  sanitizeEventText,
} from "./events.contracts.ts";

const safeInquiryText = (min: number, max: number, label: string) =>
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
      (v) => !containsDisallowedMarkup(v),
      `${label} must be plain text without HTML tags or unsafe links`,
    );

export const INQUIRY_FIELD_LIMITS = {
  nameMin: 1,
  nameMax: 200,
  emailMax: 254,
  organizationMax: 200,
  audienceMax: 200,
  messageMin: 10,
  messageMax: 5000,
} as const;

export const inquiryInput = z.strictObject({
  name: safeInquiryText(
    INQUIRY_FIELD_LIMITS.nameMin,
    INQUIRY_FIELD_LIMITS.nameMax,
    "Name",
  ),
  email: z
    .string()
    .transform((v) => sanitizeEventText(v).toLowerCase())
    .pipe(
      z
        .string()
        .email("Enter a valid email address")
        .max(INQUIRY_FIELD_LIMITS.emailMax),
    ),
  organization: z
    .string()
    .transform(sanitizeEventText)
    .pipe(
      z
        .string()
        .max(
          INQUIRY_FIELD_LIMITS.organizationMax,
          `Organization must be at most ${INQUIRY_FIELD_LIMITS.organizationMax} characters`,
        ),
    )
    .refine(
      (v) => !containsDisallowedMarkup(v),
      "Organization must be plain text without HTML tags or unsafe links",
    )
    .default(""),
  audience: safeInquiryText(1, INQUIRY_FIELD_LIMITS.audienceMax, "Audience"),
  message: safeInquiryText(
    INQUIRY_FIELD_LIMITS.messageMin,
    INQUIRY_FIELD_LIMITS.messageMax,
    "Message",
  ),
  consent: z.literal(true),
  source: z.enum(["connect"]),
  website: z.string().max(200).default(""),
  turnstileToken: z.string().max(2048),
  requestId: z.string().uuid(),
});

export type InquiryRequest = z.input<typeof inquiryInput>;
