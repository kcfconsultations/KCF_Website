import { entryTitle } from "./content-sections.js";
import { recordView } from "./content-model.js";
export function selectRecords({
  rows,
  editors,
  section,
  view,
  expanded,
  query,
  memberModalKey,
}) {
  const records = rows
    .filter((row) => row.type === section.type)
    .map((entry) => {
      const key =
        Object.keys(editors).find(
          (key) => editors[key]?.entry?.id === entry.id,
        ) || entry.id;
      const editor = editors[key];
      return {
        key,
        entry: editor?.entry || entry,
        // Keep grouping/sorting anchored to the last saved revision until draft save commits changes.
        savedEntry: editor?.baseline || entry,
      };
    });
  records.push(
    ...Object.entries(editors)
      .filter(
        ([, editor]) =>
          editor?.entry &&
          !editor.entry.id &&
          editor.entry.type === section.type,
      )
      .map(([key, editor]) => ({
        key,
        entry: editor.entry,
        savedEntry: editor.baseline || editor.entry,
      })),
  );
  records.sort((a, b) => {
    const sa = a.savedEntry || a.entry;
    const sb = b.savedEntry || b.entry;
    return (
      Number(sa.order ?? 0) - Number(sb.order ?? 0) ||
      String(sa.slug || "").localeCompare(String(sb.slug || ""))
    );
  });
  const visibleRecords = records.filter(
    ({ key, entry, savedEntry }) =>
      key !== memberModalKey &&
      recordView(savedEntry || entry) === view &&
      (expanded[key] ||
        `${entryTitle(entry)} ${entry.slug}`
          .toLowerCase()
          .includes(query.trim().toLowerCase())),
  );

  return { records, visibleRecords };
}
