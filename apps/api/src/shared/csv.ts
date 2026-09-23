export const csvCell = (value: unknown) => {
  let v = String(value ?? "");
  if (/^[\s]*[=+@-]/.test(v)) v = "'" + v;
  return '"' + v.replaceAll('"', '""') + '"';
};
