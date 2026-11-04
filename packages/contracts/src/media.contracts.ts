import { z } from "zod";
import { short, text } from "./primitives.ts";

export const mediaInput = z.strictObject({
  name: short,
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/avif"]),
  bytes: z
    .number()
    .int()
    .positive()
    .max(10 * 1024 * 1024),
  alt: text.max(500),
  caption: text.max(2000).default(""),
});

export type MediaUploadRequest = z.input<typeof mediaInput>;
