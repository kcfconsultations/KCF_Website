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
      return { key, entry: editors[key]?.entry || entry };
    });
  records.push(
    ...Object.entries(editors)
      .filter(
        ([, editor]) =>
          editor?.entry &&
          !editor.entry.id &&
          editor.entry.type === section.type,
      )
      .map(([key, editor]) => ({ key, entry: editor.entry })),
  );
  records.sort(
    (a, b) =>
      a.entry.order - b.entry.order || a.entry.slug.localeCompare(b.entry.slug),
  );
  const visibleRecords = records.filter(
    ({ key, entry }) =>
      key !== memberModalKey &&
      recordView(entry) === view &&
      (expanded[key] ||
        `${entryTitle(entry)} ${entry.slug}`
          .toLowerCase()
          .includes(query.trim().toLowerCase())),
  );

  return { records, visibleRecords };
}
