import { z } from "zod";

export const text = z.string().trim().max(12000);
export const short = z.string().trim().min(1).max(240);
export const httpsUrl = z
  .string()
  .url()
  .refine((v) => v.startsWith("https://"), "Use an HTTPS URL");
export const asset = z
  .string()
  .refine(
    (v) =>
      v.startsWith("/media/") ||
      /^\/[a-zA-Z0-9._-]+$/.test(v) ||
      /^https:\/\//.test(v),
    "Use a media URL or local bundled asset",
  );
export const strings = z.array(short).max(100);
export const link = z.strictObject({ label: short, url: httpsUrl });
export const common = { needsReview: z.boolean().default(false) };
export const copy = z.record(z.string().min(1).max(120), text);
