import React, { useEffect, useRef, useState } from "react";
import { Download, RefreshCw, Search, Trash2, UserCheck } from "lucide-react";
import {
  EVENT_DOMAINS,
  EVENT_REGISTRATION_STATUSES,
  EVENT_YEARS_OF_STUDY,
} from "@kcf/contracts";
import {
  checkInRegistration,
  deleteEventRegistration,
  fetchRegistrationDetail,
  fetchRegistrations,
  getEventCsvExportUrl,
} from "../services/recruitment-client.js";
import DeleteRegistrationDialog from "./DeleteRegistrationDialog.jsx";
import StudentDossierModal, { StatusPill } from "./StudentDossierModal.jsx";

export default function RegistrationsTab({ isOffice = false }) {
  const [filters, setFilters] = useState({
    domain: "",
    year: "",
    status: "",
    q: "",
  });
  const [debouncedQ, setDebouncedQ] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState("");
  const reqSeqRef = useRef(0);

  // Debounce search query so typing doesn't hammer the API on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(filters.q);
    }, 250);
    return () => clearTimeout(timer);
  }, [filters.q]);

  // Race-safe registrations fetch (ignores stale out-of-order responses)
  useEffect(() => {
    const seq = ++reqSeqRef.current;
    let active = true;
    const query = {
      domain: filters.domain,
      year: filters.year,
      status: filters.status,
      q: debouncedQ,
    };

    fetchRegistrations(query)
      .then((res) => {
        if (!active || seq !== reqSeqRef.current) return;
        setData(res);
        setError("");
        setLoading(false);
      })
      .catch((err) => {
        if (!active || seq !== reqSeqRef.current) return;
        setError(err?.message || "Failed to load registrations");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters.domain, filters.year, filters.status, debouncedQ, refreshTick]);

  function triggerRefresh() {
    setLoading(true);
    setError("");
    setRefreshTick((t) => t + 1);
  }

  async function handleInspect(id) {
    try {
      const detail = await fetchRegistrationDetail(id);
      setSelectedDetail(detail);
    } catch (err) {
      setError(err?.message || "Could not load student details");
    }
  }

  async function handleQuickCheckIn(e, id) {
    e.stopPropagation();
    setBusyId(id);
    try {
      await checkInRegistration(id);
      triggerRefresh();
    } catch (err) {
      setError(err?.message || "Could not mark present");
    } finally {
      setBusyId("");
    }
  }

  async function handleConfirmDelete(reg) {
    await deleteEventRegistration(reg.id);
    if (selectedDetail?.registration?.id === reg.id) {
      setSelectedDetail(null);
    }
    triggerRefresh();
  }

  const counts = data?.counts || { total: 0, byDomain: {}, byStatus: {} };
  const items = data?.items || [];

  return (
    <div className="space-y-6">
      {/* Live Domain & Total Counters */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        <div className="rounded-2xl border border-red-500/35 bg-red-600/12 p-4">
          <p className="text-xs text-[#f87171]">Total Registered</p>
          <p className="ev-heading-font mt-1 text-2xl font-semibold text-[#fafafa]">
            {counts.total}
          </p>
        </div>
        {EVENT_DOMAINS.map((domain) => (
          <button
            key={domain}
            type="button"
            aria-pressed={filters.domain === domain}
            onClick={() =>
              setFilters((f) => ({
                ...f,
                domain: f.domain === domain ? "" : domain,
              }))
            }
            className={`cursor-pointer rounded-2xl border p-4 text-left transition-colors ${
              filters.domain === domain
                ? "border-red-500/50 bg-red-600/15"
                : "border-white/[0.08] bg-[var(--ev-dash-surface)] hover:border-white/20"
            }`}
          >
            <p className="truncate text-xs text-[var(--ev-dash-muted)]">{domain}</p>
            <p className="ev-heading-font mt-1 text-xl font-semibold text-[var(--ev-dash-ink)]">
              {counts.byDomain[domain] || 0}
            </p>
          </button>
        ))}
      </div>

      {/* Filters & CSV Export Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-4">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717a]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search registrations"
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder="Search name, roll no., email, code..."
              className="ev-field-input pl-9"
            />
          </div>

          <select
            aria-label="Filter by domain"
            value={filters.domain}
            onChange={(e) => setFilters((f) => ({ ...f, domain: e.target.value }))}
            className="ev-field-input w-auto min-w-[155px]"
          >
            <option value="">All domains</option>
            {EVENT_DOMAINS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by year of study"
            value={filters.year}
            onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))}
            className="ev-field-input w-auto min-w-[130px]"
          >
            <option value="">All years</option>
            {EVENT_YEARS_OF_STUDY.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            className="ev-field-input w-auto min-w-[140px]"
          >
            <option value="">All statuses</option>
            {EVENT_REGISTRATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={triggerRefresh}
            className="ev-btn-glass inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>

          <a
            href={getEventCsvExportUrl("registrations", filters)}
            download
            className="ev-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </a>
        </div>
      </div>

      {error ? (
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-600/15 p-4 text-sm text-[#fca5a5]">
          {error}
        </div>
      ) : null}

      {/* Live Registrations Table */}
      <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/[0.08] bg-[var(--ev-dash-well)] text-xs text-[var(--ev-dash-muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Roll No.</th>
              <th className="px-4 py-3 font-medium">Domain</th>
              <th className="px-4 py-3 font-medium">Year</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {loading && items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[var(--ev-dash-muted)]">
                  Loading registrations...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[var(--ev-dash-muted)]">
                  No registered students match the current filters.
                </td>
              </tr>
            ) : (
              items.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => void handleInspect(row.id)}
                  className="cursor-pointer transition-colors hover:bg-white/[0.03]"
                >
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleInspect(row.id);
                      }}
                      className="cursor-pointer text-left font-medium text-[var(--ev-dash-ink)] hover:underline focus-visible:outline-none focus-visible:underline"
                    >
                      {row.fullName}
                    </button>
                    <p className="ev-mono text-xs text-[#71717a]">{row.shortCode}</p>
                  </td>
                  <td className="ev-mono px-4 py-3.5 text-[#cbd5e1]">{row.rollNo}</td>
                  <td className="px-4 py-3.5 text-[var(--ev-dash-ink)]">{row.domain}</td>
                  <td className="px-4 py-3.5 text-[var(--ev-dash-muted)]">{row.yearOfStudy}</td>
                  <td className="px-4 py-3.5">
                    <StatusPill status={row.status} />
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      {row.status === "registered" ? (
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={(e) => void handleQuickCheckIn(e, row.id)}
                          className="ev-btn-glass inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs"
                        >
                          <UserCheck className="h-3.5 w-3.5 text-[#4ade80]" aria-hidden="true" />
                          <span>{busyId === row.id ? "..." : "Mark present"}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleInspect(row.id);
                          }}
                          className="cursor-pointer text-xs text-[#94a3b8] hover:text-white"
                        >
                          View details
                        </button>
                      )}
                      {isOffice ? (
                        <button
                          type="button"
                          aria-label={`Delete registration for ${row.fullName}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(row);
                          }}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-red-500/30 bg-red-600/10 text-[#fca5a5] transition-colors hover:bg-red-600/25 hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <StudentDossierModal
        open={Boolean(selectedDetail)}
        detail={selectedDetail}
        formSchema={data?.campaign?.formSchema || []}
        isOffice={isOffice}
        onRequestDelete={(reg) => {
          setSelectedDetail(null);
          setDeleteTarget(reg);
        }}
        onClose={() => setSelectedDetail(null)}
      />

      {isOffice ? (
        <DeleteRegistrationDialog
          registration={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </div>
  );
}
