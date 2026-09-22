import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../lib/content";
import ContentEntryEditor from "./ContentEntryEditor";
import { SearchField } from "./AdminUI";
import {
  CalendarDays,
  Link2,
  PanelBottom,
  Radio,
  Users,
  Layers,
  Briefcase,
  FlaskConical,
  Radar,
  Plus,
} from "lucide-react";
import {
  contentSections,
  editableEntry,
  entryDirty,
  entryStatus,
  entryTitle,
} from "./content-sections";

const memberTemplate = {
  name: "",
  role: "",
  memberType: "member",
  cohort: "",
  graduationYear: null,
  biography: "",
  skills: [],
  teamSlugs: [],
  projectCredits: [],
  placements: [],
  photo: "",
  links: [],
  featured: false,
  needsReview: false,
};
const sectionIcons = {
  event: CalendarDays,
  social: Link2,
  footer: PanelBottom,
  ticker: Radio,
  members: Users,
  teams: Layers,
  cases: Briefcase,
  simulators: FlaskConical,
  radar: Radar,
};
const sectionDescriptions = {
  event: "Manage the event link and its visibility across the website.",
  social: "Keep your public social profiles connected and up to date.",
  footer: "Edit the closing message and contact links on every page.",
  ticker: "Manage the market ticker symbols and disclosure copy.",
  members: "The people behind KCF. Manage profiles, roles, and affiliations.",
  teams: "Organize the teams that bring the work together.",
  cases: "Showcase your work with considered, well-documented case studies.",
  simulators:
    "Build the interactive cases visitors can explore and learn from.",
  radar: "Curate the stories and locations on the interactive globe.",
};
const makeEditor = (entry) => ({
  entry: editableEntry(entry),
  baseline: editableEntry(entry),
  revisions: [],
  historyLoaded: false,
  historyLoading: false,
  historyError: "",
  busy: false,
  error: "",
  message: "",
});

export default function ContentWorkspace({ owner, onLeaveGuard }) {
  const [searchParams] = useSearchParams();
  const requestedEntry = searchParams.get("entry");
  const [sectionKey, setSectionKey] = useState(
    () =>
      contentSections.find((item) => item.key === searchParams.get("section"))
        ?.key || "event",
  );
  const [rows, setRows] = useState([]);
  const [media, setMedia] = useState([]);
  const [editors, setEditors] = useState({});
  const editorRef = useRef({});
  const [expanded, setExpanded] = useState(() =>
    requestedEntry ? { [requestedEntry]: true } : {},
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [view, setView] = useState("active");
  const [query, setQuery] = useState("");
  const [workspaceMessage, setWorkspaceMessage] = useState("");
  const entriesUrl = owner
    ? "/admin/content?includeDeleted=true"
    : "/admin/content";
  const mounted = useRef(true);
  const section = contentSections.find((item) => item.key === sectionKey);
  const updateEditors = useCallback((fn) => {
    editorRef.current = fn(editorRef.current);
    if (mounted.current) setEditors(editorRef.current);
  }, []);
  const patch = useCallback(
    (key, values) =>
      updateEditors((state) => ({
        ...state,
        [key]: { ...state[key], ...values },
      })),
    [updateEditors],
  );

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
      if (mounted.current) setError(failure.message);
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

  // Protect native reload/close and browser Back/Forward; shell links use the same guard.
  useEffect(() => {
    const pending = () =>
      Object.values(editorRef.current).some(
        (editor) => entryDirty(editor) || editor.busy,
      );
    const confirmLeave = () =>
      !pending() ||
      window.confirm(
        "You have unsaved changes or a request in progress. Leave Content and discard local edits?",
      );
    onLeaveGuard(confirmLeave);
    const beforeUnload = (event) => {
      if (pending()) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    const currentIndex = window.history.state?.idx;
    let restoring = false;
    // Intercept traversal before the router receives popstate where supported.
    const navigation = window.navigation;
    const navigate = (event) => {
      if (
        event.navigationType === "traverse" &&
        event.destination.sameDocument &&
        event.cancelable &&
        !confirmLeave()
      )
        event.preventDefault();
    };
    const popstate = (event) => {
      if (restoring) {
        restoring = false;
        event.stopImmediatePropagation();
        return;
      }
      if (!confirmLeave()) {
        event.stopImmediatePropagation();
        const delta = currentIndex - event.state?.idx;
        if (Number.isFinite(delta) && delta !== 0) {
          restoring = true;
          window.history.go(delta);
        }
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    if (navigation) navigation.addEventListener("navigate", navigate);
    else window.addEventListener("popstate", popstate, true);
    return () => {
      onLeaveGuard(null);
      window.removeEventListener("beforeunload", beforeUnload);
      window.removeEventListener("popstate", popstate, true);
      navigation?.removeEventListener("navigate", navigate);
    };
  }, [onLeaveGuard]);

  const history = useCallback(
    async (key) => {
      const editor = editorRef.current[key];
      if (!editor?.entry.id || editor.historyLoading || editor.historyLoaded)
        return;
      patch(key, { historyLoading: true, historyError: "" });
      try {
        const revisions = await api(
          `/admin/content/${editor.entry.id}/revisions`,
        );
        if (editorRef.current[key]?.entry.version === editor.entry.version)
          patch(key, { revisions, historyLoaded: true });
      } catch (failure) {
        if (editorRef.current[key]?.entry.version === editor.entry.version)
          patch(key, { historyError: failure.message });
      } finally {
        if (editorRef.current[key]?.entry.version === editor.entry.version)
          patch(key, { historyLoading: false });
      }
    },
    [patch],
  );
  const openEditor = useCallback(
    (entry, knownKey) => {
      const key =
        knownKey ||
        Object.keys(editorRef.current).find(
          (key) => editorRef.current[key].entry.id === entry.id,
        ) ||
        entry.id;
      if (!editorRef.current[key])
        updateEditors((state) => ({ ...state, [key]: makeEditor(entry) }));
      void history(key);
      return key;
    },
    [history, updateEditors],
  );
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
              .filter((editor) => editor.entry.type === section.type)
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
      setExpanded((state) => ({ ...state, [key]: true }));
      setQuery("");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setCreating(false);
    }
  }

  async function reload(key) {
    const editor = editorRef.current[key];
    if (
      entryDirty(editor) &&
      !window.confirm(
        "Discard this entry's unsaved changes and reload its latest saved revision?",
      )
    )
      return;
    patch(key, { busy: true, error: "" });
    try {
      const entries = await api(entriesUrl);
      const entry = entries.find((row) => row.id === editor.entry.id);
      if (!entry)
        throw new Error("Entry not found. Your local edits have been kept.");
      setRows(entries);
      updateEditors((state) => ({
        ...state,
        [key]: { ...makeEditor(entry), busy: true },
      }));
      await history(key);
    } catch (failure) {
      patch(key, { error: failure.message });
    } finally {
      patch(key, { busy: false });
    }
  }

  async function action(key, operation, revisionId) {
    const editor = editorRef.current[key];
    if (editor.busy) return;
    if (
      ["archive", "delete"].includes(operation) &&
      !window.confirm(
        operation === "delete"
          ? `Delete “${entryTitle(editor.entry)}” from the website and workspace? Its revision history will be retained. Any unsaved edits in this entry will be discarded.`
          : `Archive “${entryTitle(editor.entry)}” for everyone? It will leave the active workspace; published website content stays live. Any unsaved edits in this entry will be discarded.`,
      )
    )
      return;
    if (
      ["rollback", "unpublish"].includes(operation) &&
      entryDirty(editor) &&
      !window.confirm(
        "This action discards this entry's unsaved edits. Continue?",
      )
    )
      return;
    patch(key, { busy: true, error: "", message: "" });
    const entry = structuredClone(editor.entry);
    try {
      let saved;
      if (operation === "save") {
        const body = {
          payload: entry.payload,
          order: entry.order,
          enabled: entry.enabled,
        };
        const result = await api(
          "/admin/content" + (entry.id ? "/" + entry.id : ""),
          {
            method: entry.id ? "PUT" : "POST",
            body: JSON.stringify(
              entry.id
                ? { ...body, expectedVersion: entry.version }
                : { ...body, type: entry.type, slug: entry.slug },
            ),
          },
        );
        saved = {
          ...entry,
          id: result.id,
          version: result.version,
          status: "draft",
          payload: result.revision.payload,
        };
      } else {
        await api(
          `/admin/content/${entry.id}${operation === "delete" ? "" : "/" + operation}`,
          {
            method: operation === "delete" ? "DELETE" : "POST",
            body: JSON.stringify({
              expectedVersion: entry.version,
              ...(revisionId ? { revisionId } : {}),
            }),
          },
        );
        const entries = await api(entriesUrl);
        saved = entries.find((row) => row.id === entry.id);
        if (!saved)
          throw new Error(
            "Action completed, but the entry could not be refreshed. Reload saved entry before continuing.",
          );
      }
      // Replace only the affected editor. Other panels may contain unsaved work.
      const message = {
        save: "Draft saved; publish to update the website",
        publish: "Latest saved revision published",
        unpublish: "Unpublished",
        rollback: "Revision restored and published",
        archive:
          "Entry archived for everyone. Website publication is unchanged.",
        unarchive: "Entry restored to the active workspace",
        delete: "Entry deleted. Its revision history is retained in Deleted.",
      }[operation];
      if (["archive", "unarchive", "delete"].includes(operation)) {
        setWorkspaceMessage(message);
        setExpanded((state) => ({ ...state, [key]: false }));
      }
      updateEditors((state) => ({
        ...state,
        [key]: { ...makeEditor(saved), busy: true, message },
      }));
      setRows((state) => [
        ...state.filter((row) => row.id !== saved.id),
        saved,
      ]);
      await history(key);
    } catch (failure) {
      patch(key, {
        error:
          failure.message +
          " Your local edits have been kept. Reload saved entry if the server version has changed.",
      });
    } finally {
      patch(key, { busy: false });
    }
  }

  const records = rows
    .filter((row) => row.type === section.type)
    .map((entry) => {
      const key =
        Object.keys(editors).find(
          (key) => editors[key].entry.id === entry.id,
        ) || entry.id;
      return { key, entry: editors[key]?.entry || entry };
    });
  records.push(
    ...Object.entries(editors)
      .filter(
        ([, editor]) => !editor.entry.id && editor.entry.type === section.type,
      )
      .map(([key, editor]) => ({ key, entry: editor.entry })),
  );
  records.sort(
    (a, b) =>
      a.entry.order - b.entry.order || a.entry.slug.localeCompare(b.entry.slug),
  );
  const recordView = (entry) =>
    entry.deleted_at ? "deleted" : entry.archived_at ? "archived" : "active";
  const visibleRecords = records.filter(
    ({ key, entry }) =>
      recordView(entry) === view &&
      (expanded[key] ||
        `${entryTitle(entry)} ${entry.slug}`
          .toLowerCase()
          .includes(query.trim().toLowerCase())),
  );
  function renderEditor(key) {
    return editors[key] ? (
      <ContentEntryEditor
        editor={editors[key]}
        section={section}
        media={media}
        owner={owner}
        onChange={(entry) => patch(key, { entry, message: "" })}
        onAction={(operation, revisionId) =>
          void action(key, operation, revisionId)
        }
        onReload={() => void reload(key)}
        onHistory={() => void history(key)}
      />
    ) : (
      <p>Loading settings…</p>
    );
  }
  return (
    <div className="admin-content content-workspace">
      <aside>
        <nav aria-label="Content settings">
          {contentSections.map((item, index) => {
            const Icon = sectionIcons[item.key];
            return (
              <React.Fragment key={item.key}>
                {(index === 0 || index === 4) && (
                  <span className="content-nav-heading">
                    {index === 0 ? "Site settings" : "Collections"}
                  </span>
                )}
                <button
                  key={item.key}
                  disabled={creating}
                  aria-current={sectionKey === item.key ? "page" : undefined}
                  onClick={() => {
                    if (sectionKey !== item.key) {
                      setSectionKey(item.key);
                      setExpanded({});
                      setError("");
                      setView("active");
                      setWorkspaceMessage("");
                      setQuery("");
                    }
                  }}
                >
                  <Icon size={15} aria-hidden="true" />
                  {item.label}
                </button>
              </React.Fragment>
            );
          })}
        </nav>
      </aside>
      <section className="content-settings-panel" aria-label={section.label}>
        <div className="content-section-heading">
          <h2>{section.label}</h2>
          <p>{sectionDescriptions[section.key]}</p>
        </div>
        {error && (
          <p role="alert" className="admin-error">
            {error}
          </p>
        )}
        {loading ? (
          <p>Loading content…</p>
        ) : error && !rows.length ? (
          <button onClick={() => void load()}>Retry loading content</button>
        ) : (
          <>
            {section.direct ? (
              directEntry ? (
                renderEditor(directEntry.id)
              ) : (
                <p>
                  Settings are unavailable.{" "}
                  <button onClick={() => void load()}>
                    Retry loading content
                  </button>
                </p>
              )
            ) : (
              <>
                <div className="content-collection-toolbar">
                  <div
                    className="admin-actions content-view-switch"
                    role="group"
                    aria-label="Collection view"
                  >
                    {["active", "archived", ...(owner ? ["deleted"] : [])].map(
                      (filter) => (
                        <button
                          key={filter}
                          aria-pressed={view === filter}
                          onClick={() => {
                            setView(filter);
                            setWorkspaceMessage("");
                          }}
                        >
                          {
                            {
                              active: "Active",
                              archived: "Archived",
                              deleted: "Deleted",
                            }[filter]
                          }{" "}
                          (
                          {
                            records.filter(
                              ({ entry }) => recordView(entry) === filter,
                            ).length
                          }
                          )
                        </button>
                      ),
                    )}
                  </div>
                  {view === "active" && (
                    <button
                      className="admin-primary"
                      disabled={creating}
                      onClick={() => void addEntry()}
                    >
                      <Plus size={15} aria-hidden="true" />
                      Add {section.singular}
                    </button>
                  )}
                </div>
                <div className="admin-toolbar">
                  <SearchField
                    value={query}
                    onChange={setQuery}
                    label={`Search ${section.label.toLowerCase()}`}
                    placeholder="Search by title or slug…"
                  />
                  <span className="admin-muted">
                    {visibleRecords.length} shown
                  </span>
                </div>
                {query && (
                  <p className="content-help">
                    Open editors stay visible so your work is not hidden by
                    search.
                  </p>
                )}
                {view === "archived" && (
                  <p className="content-help">
                    This archive is shared by all administrators and editors.
                    Archiving does not unpublish content.
                  </p>
                )}
                {view === "deleted" && (
                  <p className="content-help">
                    Owners can inspect retained history here. Deleted entries
                    cannot be edited or republished.
                  </p>
                )}
                {workspaceMessage && <p role="status">{workspaceMessage}</p>}
                {!visibleRecords.length && (
                  <p className="admin-empty">
                    {query ? (
                      "No matching records. Try another title or slug."
                    ) : (
                      <>
                        No {view === "active" ? "" : view + " "}
                        {section.label.toLowerCase()} yet.
                      </>
                    )}
                  </p>
                )}
                {visibleRecords.map(({ key, entry }) => (
                  <details
                    className="content-entry"
                    data-entry-key={key}
                    key={key}
                    open={!!expanded[key]}
                  >
                    <summary
                      onClick={(event) => {
                        event.preventDefault();
                        if (!expanded[key]) openEditor(entry, key);
                        setExpanded((state) => ({
                          ...state,
                          [key]: !state[key],
                        }));
                      }}
                    >
                      <span>{entryTitle(entry)}</span>
                      <span className="content-entry-status">
                        {entryStatus(entry)}
                        {entry.payload.needsReview ? " · Needs review" : ""}
                        {editors[key] && entryDirty(editors[key])
                          ? " · Unsaved changes"
                          : ""}
                      </span>
                    </summary>
                    {expanded[key] && renderEditor(key)}
                  </details>
                ))}
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
