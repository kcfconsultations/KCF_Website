import useSettingsData from "./useSettingsData.js";
import { selectRecords } from "../settings-selectors.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { settingsSections } from "../settings-sections.js";
import { makeEditor } from "../settings-model.js";
import useSettingsEditors from "./useSettingsEditors.js";
import useSettingsLeaveGuard from "./useSettingsLeaveGuard.js";
import { showToast } from "../../../../components/toast.js";

export default function useSettingsWorkspace({ isOwner, onLeaveGuard }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [expanded, setExpanded] = useState({});
  const [view, setView] = useState("active");
  const [query, setQuery] = useState("");

  const location = useLocation();
  const searchSection = new URLSearchParams(location.search).get("section");
  const initialKey =
    settingsSections.find((item) => item.key === searchSection)?.key ||
    settingsSections[0]?.key ||
    "social";
  const [sectionKey, setSectionKey] = useState(initialKey);

  const entriesUrl = isOwner
    ? "/admin/settings?includeDeleted=true"
    : "/admin/settings";
  const mounted = useRef(true);
  const isMounted = useCallback(() => mounted.current, []);
  const section = settingsSections.find((item) => item.key === sectionKey);

  const editorState = useSettingsEditors({
    mounted,
    entriesUrl,
    setRows,
    onLifecycle: (key) => {
      setExpanded((state) => ({ ...state, [key]: false }));
    },
  });
  const { editors, editorRef, updateEditors, openEditor } = editorState;
  useSettingsLeaveGuard(editorRef, onLeaveGuard);

  const load = useSettingsData({
    isMounted,
    entriesUrl,
    setLoading,
    setError,
    setRows,
  });
  useEffect(() => {
    mounted.current = true;
    void load();
    return () => {
      mounted.current = false;
    };
  }, [load]);

  const selectSection = (key) => {
    if (sectionKey === key) return;
    setSectionKey(key);
    setExpanded({});
    setError("");
    setView("active");
    setQuery("");
  };

  const selectView = (filter) => {
    setView(filter);
  };

  const toggleEntry = (key, entry) => {
    if (!expanded[key]) openEditor(entry, key);
    setExpanded((state) => ({ ...state, [key]: !state[key] }));
  };

  const directEntry = section?.direct
    ? rows.find((row) => row.type === section.type)
    : null;

  useEffect(() => {
    if (!directEntry?.id) return;
    openEditor(directEntry);
    setExpanded((state) => ({ ...state, [directEntry.id]: true }));
  }, [directEntry, openEditor]);

  const existingSlugs = new Set(rows.map((row) => row.slug));

  async function createEntry() {
    if (!section) return;
    setCreating(true);
    setError("");
    try {
      const key = `new-${section.type}-${Date.now()}`;
      const entry = {
        type: section.type,
        slug: "",
        order:
          Math.max(
            0,
            ...rows
              .filter((row) => row.type === section.type)
              .map((row) => row.order),
          ) + 1,
        enabled: true,
        payload: {
          label: "",
          metric: "",
          tag: "",
          category: "",
          lat: 0,
          lon: 0,
        },
      };
      updateEditors((state) => ({
        ...state,
        [key]: makeEditor(entry),
      }));
      setExpanded((state) => ({ ...state, [key]: true }));
    } catch (failure) {
      showToast({
        type: "error",
        title: "Settings entry could not be created",
        message: failure.message,
      });
    } finally {
      setCreating(false);
    }
  }

  const { records, visibleRecords } = selectRecords({
    rows,
    editors,
    section,
    view,
    expanded,
    query,
  });

  return {
    ...editorState,
    sectionKey,
    section,
    selectSection,
    selectView,
    creating,
    createEntry,
    addEntry: createEntry,
    expanded,
    setExpanded,
    toggleEntry,
    view,
    setView,
    query,
    setQuery,
    existingSlugs,
    error,
    loading,
    rows,
    load,
    directEntry,
    records,
    visibleRecords,
  };
}
