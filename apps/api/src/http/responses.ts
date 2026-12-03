import type { Context } from "hono";

export function csvAttachment(c: Context, filename: string, csv: string) {
  return c.text(csv, 200, {
    "Content-Type": "text/csv; charset=UTF-8",
    "Content-Disposition": `attachment; filename="${filename}"`,
  });
}

export function xlsxAttachment(
  c: Context,
  filename: string,
  bytes: Uint8Array,
) {
  return new Response(bytes as unknown as BodyInit, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
