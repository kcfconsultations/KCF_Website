export function entryDirty(editor) {
  if (!editor?.entry || !editor?.baseline) return false;
  return (
    !editor.entry.id ||
    JSON.stringify({
      payload: editor.entry.payload,
      order: editor.entry.order,
      enabled: editor.entry.enabled,
    }) !==
      JSON.stringify({
        payload: editor.baseline.payload,
        order: editor.baseline.order,
        enabled: editor.baseline.enabled,
      })
  );
}

export function entryChanged(editor) {
  if (!editor?.entry || !editor?.baseline) return false;
  return (
    JSON.stringify({
      payload: editor.entry.payload,
      order: editor.entry.order,
      slug: editor.entry.slug,
      enabled: editor.entry.enabled,
    }) !==
    JSON.stringify({
      payload: editor.baseline.payload,
      order: editor.baseline.order,
      slug: editor.baseline.slug,
      enabled: editor.baseline.enabled,
    })
  );
}
