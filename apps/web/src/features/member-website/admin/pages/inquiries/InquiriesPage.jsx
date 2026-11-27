import React, { useState } from "react";
import { Download } from "lucide-react";
import { api } from "../../../../../shared/api/client.js";
import Button from "../../../components/Button.jsx";
import EmptyState from "../../../components/EmptyState.jsx";
import SearchField from "../../../components/SearchField.jsx";
import StatusFilter from "../../../components/StatusFilter.jsx";
import { downloadCsv } from "../../../lib/csv.js";
import AdminToolbar from "../../components/AdminToolbar.jsx";
import { readable } from "../../lib/format.js";
import { matches } from "../../lib/search.js";
import InquiryCard from "./InquiryCard.jsx";

export default function InquiriesPage({ data, isOwner, busy, run }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const records = data.filter(
    (item) =>
      (status === "all" || item.status === status) &&
      matches(query, item.name, item.email, item.organization, item.message),
  );
  return (
    <div data-component="admin-inquiries">
      <AdminToolbar
        countBelow
        countLabel={`${records.length} of ${data.length} inquiries on this page`}
        actions={
          <Button
            disabled={busy}
            onClick={() =>
              run(async () => {
                const csv = await api("/admin/inquiries/export");
                downloadCsv(csv, "inquiries.csv");
              }, "Inquiries exported")
            }
          >
            <Download size={16} aria-hidden="true" />
            Export CSV
          </Button>
        }
      >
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
          formatOption={readable}
        />
      </AdminToolbar>
      {records.length ? (
        <div className="admin-inbox-list">
          {records.map((item) => (
            <InquiryCard
              key={item.id}
              item={item}
              isOwner={isOwner}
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
