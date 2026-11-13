import { api } from "../../../../../../shared/api/client.js";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { contentSections, entryTitle } from "../content-sections.js";
import { memberTemplate, makeEditor, recordView } from "../editor-model.js";
import useContentEditors from "./useContentEditors.js";
import useContentLeaveGuard from "./useContentLeaveGuard.js";
import { showToast } from "../../../../components/toast.js";

export default function useContentWorkspace({ isOwner, onLeaveGuard }) {
  const [searchParams] = useSearchParams();
  const requestedEntry = searchParams.get("entry");
  const [sectionKey, setSectionKey] = useState(
    () =>
      contentSections.find((item) => item.key === searchParams.get("section"))
        ?.key || "members",
  );
  const [rows, setRows] = useState([]);
  const [media, setMedia] = useState([]);
  const [expanded, setExpanded] = useState(() =>
    requestedEntry ? { [requestedEntry]: true } : {},
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [memberModalKey, setMemberModalKey] = useState(null);
  const [creating, setCreating] = useState(false);
  const [view, setView] = useState("active");
  const [query, setQuery] = useState("");
  const entriesUrl = isOwner
    ? "/admin/content?includeDeleted=true"
    : "/admin/content";
  const mounted = useRef(true);
  const section = contentSections.find((item) => item.key === sectionKey);

  const editorState = useContentEditors({
    mounted,
    entriesUrl,
    setRows,
    onLifecycle: (key) => {
      setExpanded((state) => ({ ...state, [key]: false }));
    },
  });
  const { editors, editorRef, updateEditors, openEditor } = editorState;
  useContentLeaveGuard(editorRef, onLeaveGuard);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [entries, assets] = await Promise.all([
        api(entriesUrl),
        api("/admin/media"),
      ]);
      if (mounted.current) {
        setRows(entries);
        setMedia(assets);
      }
    } catch (failure) {
      if (mounted.current) {
        setError(failure.message);
        showToast({
          type: "error",
          title: "Content data could not be loaded",
          message: failure.message,
        });
      }
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [entriesUrl]);
  useEffect(() => {
    mounted.current = true;
    void Promise.resolve().then(load);
    return () => {
      mounted.current = false;
    };
  }, [load]);

  const directEntry = section.direct
    ? rows.find((row) => row.type === section.type)
    : null;
  useEffect(() => {
    const entry = rows.find((row) => row.id === requestedEntry);
    if (entry) openEditor(entry);
  }, [requestedEntry, rows, openEditor]);
  useEffect(() => {
    if (directEntry) openEditor(directEntry);
  }, [directEntry, openEditor]);

  async function addEntry() {
    setCreating(true);
    setError("");
    try {
      const templates = await api("/admin/templates");
      const key = "new-" + crypto.randomUUID();
      const entry = {
        type: section.type,
        slug: "",
        order:
          Math.max(
            -1,
            ...rows
              .filter((row) => row.type === section.type)
              .map((row) => row.order),
            ...Object.values(editorRef.current)
              .filter((editor) => editor?.entry?.type === section.type)
              .map((editor) => editor.entry.order),
          ) + 1,
        enabled: true,
        payload:
          section.type === "member"
            ? memberTemplate
            : section.type === "team"
              ? { name: "", description: "", needsReview: false }
              : templates.find((row) => row.type === section.type)?.payload ||
                {},
      };
      updateEditors((state) => ({
        ...state,
        [key]: makeEditor(entry),
      }));
      if (section.type === "member") setMemberModalKey(key);
      else setExpanded((state) => ({ ...state, [key]: true }));
      setQuery("");
    } catch (failure) {
      showToast({
        type: "error",
        title: "Content template could not be loaded",
        message: failure.message,
      });
    } finally {
      setCreating(false);
    }
  }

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
      key !== memberModalKey && recordView(entry) === view &&
      (expanded[key] ||
        `${entryTitle(entry)} ${entry.slug}`
          .toLowerCase()
          .includes(query.trim().toLowerCase())),
  );

  function selectSection(key) {
    if (sectionKey === key) return;
    setSectionKey(key);
    setExpanded({});
    setError("");
    setView("active");
    setQuery("");
  }
  function selectView(filter) {
    setView(filter);
  }
  function toggleEntry(key, entry) {
    if (!expanded[key]) openEditor(entry, key);
    setExpanded((state) => ({ ...state, [key]: !state[key] }));
  }
  return {
    ...editorState,
    memberModalKey,
    setMemberModalKey,
    sectionKey,
    section,
    rows,
    media,
    expanded,
    loading,
    error,
    creating,
    view,
    query,
    directEntry,
    records,
    visibleRecords,
    load,
    addEntry,
    selectSection,
    selectView,
    toggleEntry,
    setQuery,
  };
}
