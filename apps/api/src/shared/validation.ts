import type { Context } from "hono";
import { z, type ZodType } from "zod";

export const idSchema = z.string().uuid();
export const userIdSchema = z.string().trim().min(1).max(128);
export const offsetQuerySchema = z.coerce.number().int().min(0).default(0);

export async function parseBody<T>(
  c: Context,
  schema: ZodType<T>,
): Promise<T> {
  return schema.parse(await c.req.json());
}

export function parseUuidParam(c: Context, name = "id"): string {
  return idSchema.parse(c.req.param(name));
}

export function parseOffset(c: Context): number {
  return offsetQuerySchema.parse(c.req.query("offset") || 0);
}
