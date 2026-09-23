import InquiryCard from "../inquiries/InquiryCard.jsx";
import StatusFilter from "../components/StatusFilter.jsx";
import { matches } from "../lib/search.js";
import { api } from "../../../shared/api/client.js";
import React, { useState } from "react";
import { Download } from "lucide-react";

import { EmptyState, SearchField } from "../components/AdminUI.jsx";

export default function InquiriesPage({ data, owners, busy, run }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const records = data.filter(
    (item) =>
      (status === "all" || item.status === status) &&
      matches(query, item.name, item.email, item.organization, item.message),
  );
  return (
    <div data-component="admin-inquiries">
      <div className="admin-toolbar">
        <SearchField
          label="Search this inquiry page"
          placeholder="Search this page…"
          value={query}
          onChange={setQuery}
        />
        <StatusFilter
          value={status}
          onChange={setStatus}
          options={["new", "read", "archived"]}
        />
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              const csv = await api("/admin/inquiries/export");
              const url = URL.createObjectURL(
                new Blob([csv], { type: "text/csv" }),
              );
              const anchor = document.createElement("a");
              anchor.href = url;
              anchor.download = "inquiries.csv";
              anchor.click();
              URL.revokeObjectURL(url);
            }, "Inquiries exported")
          }
        >
          <Download size={16} aria-hidden="true" />
          Export CSV
        </button>
      </div>
      <p className="admin-result-count">
        {records.length} of {data.length} inquiries on this page
      </p>
      {records.length ? (
        <div className="admin-inbox-list">
          {records.map((item) => (
            <InquiryCard
              key={item.id}
              item={item}
              owners={owners}
              busy={busy}
              run={run}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title={data.length ? "No matching inquiries" : "A clear inbox"}
        >
          {data.length
            ? "Try another search or status filter."
            : "New website connection requests will appear here."}
        </EmptyState>
      )}
    </div>
  );
}
