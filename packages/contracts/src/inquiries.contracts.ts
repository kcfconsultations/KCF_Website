import { z } from "zod";
import { short, text } from "./primitives.ts";

export const inquiryInput = z.strictObject({
  name: short,
  email: z.string().email().max(254),
  organization: text.max(200).default(""),
  audience: short,
  message: text.min(10).max(5000),
  consent: z.literal(true),
  source: z.enum(["connect"]),
  website: z.string().max(200).default(""),
  turnstileToken: z.string().max(2048),
  requestId: z.string().uuid(),
});

export type InquiryRequest = z.input<typeof inquiryInput>;
