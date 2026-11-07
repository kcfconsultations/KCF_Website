import React, { useState } from "react";
import EmptyState from "../../../components/EmptyState.jsx";
import SearchField from "../../../components/SearchField.jsx";
import AdminToolbar from "../../components/AdminToolbar.jsx";
import { matches } from "../../lib/search.js";
import MediaCard from "./MediaCard.jsx";
import MediaUploadForm from "./MediaUploadForm.jsx";

export default function MediaPage({ data, isOwner, busy, run }) {
  const [query, setQuery] = useState("");
  const records = data.filter((asset) =>
    matches(query, asset.name, asset.alt, asset.caption),
  );
  return (
    <div data-component="admin-media">
      <MediaUploadForm busy={busy} run={run} />
      <AdminToolbar
        countLabel={`${records.length} of ${data.length} loaded images`}
      >
        <SearchField
          label="Search loaded media"
          placeholder="Search images by name or alt text…"
          value={query}
          onChange={setQuery}
        />
      </AdminToolbar>
      {records.length ? (
        <div className="admin-media-grid">
          {records.map((asset) => (
            <MediaCard
              key={asset.id}
              asset={asset}
              isOwner={isOwner}
              busy={busy}
              run={run}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title={query ? "No matching images" : "Your library starts here"}
        >
          {query
            ? "Try another name or clear your search."
            : "Upload an image above to make it available to content editors."}
        </EmptyState>
      )}
    </div>
  );
}
