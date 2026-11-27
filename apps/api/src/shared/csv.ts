export const csvCell = (value: unknown): string => {
  let formatted = String(value ?? "");
  if (/^[\s]*[=+@-]/.test(formatted)) formatted = "'" + formatted;
  return '"' + formatted.replaceAll('"', '""') + '"';
};

export function formatCsv(
  headers: readonly string[],
  rows: readonly (readonly unknown[])[],
): string {
  return [
    headers.join(","),
    ...rows.map((row) => row.map(csvCell).join(",")),
  ].join("\r\n");
}
