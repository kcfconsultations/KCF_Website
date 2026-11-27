import React, { useState } from "react";
import EmptyState from "../../../components/EmptyState.jsx";
import SearchField from "../../../components/SearchField.jsx";
import AdminToolbar from "../../components/AdminToolbar.jsx";
import { readable } from "../../lib/format.js";
import { matches } from "../../lib/search.js";
import ActivityEvent from "./ActivityEvent.jsx";

export default function ActivityPage({ data }) {
  const [query, setQuery] = useState("");
  const records = data.filter((event) =>
    matches(
      query,
      event.action,
      readable(event.action),
      event.actor,
      event.resource,
    ),
  );
  return (
    <div data-component="admin-activity">
      <AdminToolbar countLabel={`${records.length} events on this page`}>
        <SearchField
          label="Search this activity page"
          placeholder="Search this page by action, actor, or resource…"
          value={query}
          onChange={setQuery}
        />
      </AdminToolbar>
      {records.length ? (
        <div className="admin-activity-list">
          {records.map((event) => (
            <ActivityEvent key={event.id} event={event} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={query ? "No matching activity" : "Nothing recorded yet"}
        >
          {query
            ? "Try another action or clear the search."
            : "Changes to your workspace will appear here automatically."}
        </EmptyState>
      )}
    </div>
  );
}
