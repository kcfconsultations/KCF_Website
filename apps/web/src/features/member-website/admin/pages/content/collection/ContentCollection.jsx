import MemberCollection from "./MemberCollection.jsx";
import React from "react";
import SearchField from "../../../../components/SearchField.jsx";
import AdminToolbar from "../../../components/AdminToolbar.jsx";
import ContentCollectionToolbar from "./ContentCollectionToolbar.jsx";
import ContentCollectionEntry from "./ContentCollectionEntry.jsx";

export default function ContentCollection({ workspace, isOwner }) {
  const { query, setQuery, section, visibleRecords, view } = workspace;

  const isMembersSection = section.key === "members";

  return (
    <>
      <ContentCollectionToolbar workspace={workspace} isOwner={isOwner} />
      <AdminToolbar countLabel={`${visibleRecords.length} shown`}>
        <SearchField
          value={query}
          onChange={setQuery}
          label={`Search ${section.label.toLowerCase()}`}
          placeholder="Search by title or slug…"
        />
      </AdminToolbar>
      {query && (
        <p className="content-help">
          Open editors stay visible so your work is not hidden by search.
        </p>
      )}
      {view === "archived" && (
        <p className="content-help">
          This archive is shared by all administrators and editors. Archiving
          unpublishes the entry from the live website and moves it to this tab.
        </p>
      )}
      {view === "deleted" && (
        <p className="content-help">
          Owners can inspect retained history here. Deleted entries cannot be
          edited or republished.
        </p>
      )}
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

      {isMembersSection ? (
        <MemberCollection workspace={workspace} isOwner={isOwner} />
      ) : (
        visibleRecords.map(({ key, entry }) => (
          <ContentCollectionEntry
            key={key}
            editorKey={key}
            entry={entry}
            workspace={workspace}
            isOwner={isOwner}
          />
        ))
      )}
    </>
  );
}
