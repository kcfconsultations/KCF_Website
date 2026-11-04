import type { Context } from "hono";

export function csvAttachment(c: Context, filename: string, csv: string) {
  return c.text(csv, 200, {
    "Content-Type": "text/csv; charset=UTF-8",
    "Content-Disposition": `attachment; filename="${filename}"`,
  });
}
