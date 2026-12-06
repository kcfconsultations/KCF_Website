import React, { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { EVENT_DOMAINS } from "@kcf/contracts";
import {
  checkInRegistration,
  deleteEventRegistration,
  fetchRegistrationDetail,
  fetchRegistrations,
  getEventWorkbookExportUrl,
} from "../services/recruitment-client.js";
import DeleteRegistrationDialog from "./DeleteRegistrationDialog.jsx";
import StudentDossierModal, { StatusPill } from "./StudentDossierModal.jsx";
import EventSelect from "../components/EventSelect.jsx";
import {
  DashboardRefreshButton,
  DashboardSearchInput,
  DeleteIconButton,
  MarkPresentButton,
} from "./DashboardControls.jsx";
import { showEventToast } from "./event-toast.js";
import {
  DOMAIN_FILTER_OPTIONS,
  STATUS_FILTER_OPTIONS,
  YEAR_FILTER_OPTIONS,
} from "./dashboard.utils.js";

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
        setLoading(false);
      })
      .catch((err) => {
        if (!active || seq !== reqSeqRef.current) return;
        showEventToast({
          type: "error",
          title: "Load failed",
          message: err?.message || "Failed to load registrations",
        });
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters.domain, filters.year, filters.status, debouncedQ, refreshTick]);

  function triggerRefresh() {
    setLoading(true);
    setRefreshTick((t) => t + 1);
  }

  async function handleInspect(id) {
    try {
      const detail = await fetchRegistrationDetail(id);
      setSelectedDetail(detail);
    } catch (err) {
      showEventToast({
        type: "error",
        title: "Load failed",
        message: err?.message || "Could not load student details",
      });
    }
  }

  async function handleQuickCheckIn(e, id) {
    e.stopPropagation();
    setBusyId(id);
    try {
      const updated = await checkInRegistration(id);
      showEventToast({
        type: "success",
        title: "Checked in",
        message: `${updated.fullName} marked present.`,
      });
      triggerRefresh();
    } catch (err) {
      showEventToast({
        type: "error",
        title: "Check-in failed",
        message: err?.message || "Could not mark present",
      });
    } finally {
      setBusyId("");
    }
  }

  async function handleConfirmDelete(reg) {
    await deleteEventRegistration(reg.id);
    if (selectedDetail?.registration?.id === reg.id) {
      setSelectedDetail(null);
    }
    showEventToast({
      type: "success",
      title: "Registration deleted",
      message: `${reg.fullName} (${reg.rollNo})`,
    });
    triggerRefresh();
  }

  const counts = data?.counts || { total: 0, byDomain: {}, byStatus: {} };
  const items = data?.items || [];

  return (
    <div className="space-y-6">
      {/* Operations Summary: Total Registered + Domain Breakdown */}
      <div
        data-part="dashboard-summary-strip"
        className="grid grid-cols-1 gap-3 lg:grid-cols-12"
      >
        {/* Hero Total Tile */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#ED2338]/30 bg-gradient-to-br from-[#ED2338]/14 via-[#141418] to-[#111115] px-5 py-4 lg:col-span-3">
          <span className="ev-mono text-[11px] font-medium tracking-[0.14em] text-[#f87171] uppercase">
            Total Registered
          </span>

          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="ev-heading-font text-4xl leading-none font-bold tracking-tight tabular-nums text-[#F0EDE5]">
              {counts.total}
            </span>
            <span className="text-xs text-[#94a3b8]">
              {counts.total === 1 ? "applicant" : "applicants"}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/[0.08] pt-3 text-[11px] text-[#94a3b8]">
            <span>
              Evaluated:{" "}
              <strong className="font-semibold tabular-nums text-[#F0EDE5]">
                {(counts.byStatus?.evaluated || 0) +
                  (counts.byStatus?.nominated || 0) +
                  (counts.byStatus?.invited || 0)}
              </strong>
            </span>
            <span>
              Nominated:{" "}
              <strong className="font-semibold tabular-nums text-[#F0EDE5]">
                {(counts.byStatus?.nominated || 0) +
                  (counts.byStatus?.invited || 0)}
              </strong>
            </span>
          </div>
        </div>

        {/* Interactive Domain Breakdown Panel */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-4 lg:col-span-9">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="ev-mono text-[11px] font-medium tracking-[0.14em] text-[#94a3b8] uppercase">
              By Domain
            </span>
            {filters.domain ? (
              <button
                type="button"
                onClick={() => setFilters((f) => ({ ...f, domain: "" }))}
                className="cursor-pointer text-xs font-medium text-[#f87171] transition-colors hover:text-white"
              >
                Clear filter
              </button>
            ) : (
              <span className="text-[11px] text-[#71717a]">
                Click a domain to filter
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {EVENT_DOMAINS.map((domain) => {
              const count = counts.byDomain[domain] || 0;
              const active = filters.domain === domain;
              return (
                <button
                  key={domain}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setFilters((f) => ({
                      ...f,
                      domain: f.domain === domain ? "" : domain,
                    }))
                  }
                  className={`group flex cursor-pointer items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all ${
                    active
                      ? "border-[#ED2338]/60 bg-[#ED2338]/12 text-[#F0EDE5]"
                      : "border-white/[0.07] bg-[#17171C] text-[#CBD5E1] hover:border-white/[0.18] hover:bg-[#1C1C22] hover:text-[#F0EDE5]"
                  }`}
                >
                  <span className="truncate text-xs font-medium" title={domain}>
                    {domain}
                  </span>
                  <span
                    className={`ev-mono shrink-0 rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
                      active
                        ? "bg-[#ED2338]/25 text-[#fca5a5]"
                        : count > 0
                          ? "bg-white/[0.08] text-[#F0EDE5]"
                          : "bg-white/[0.03] text-[#71717a]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filters & CSV Export Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-3.5 xl:flex-row xl:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <DashboardSearchInput
            value={filters.q}
            onChange={(q) => setFilters((f) => ({ ...f, q }))}
            ariaLabel="Search registrations"
            className="min-w-[220px] flex-1"
          />

          <EventSelect
            id="reg-filter-domain"
            ariaLabel="Filter by domain"
            value={filters.domain}
            onChange={(val) => setFilters((f) => ({ ...f, domain: val }))}
            options={DOMAIN_FILTER_OPTIONS}
            placeholder="All domains"
            className="w-full sm:w-[190px]"
          />

          <EventSelect
            id="reg-filter-year"
            ariaLabel="Filter by year of study"
            value={filters.year}
            onChange={(val) => setFilters((f) => ({ ...f, year: val }))}
            options={YEAR_FILTER_OPTIONS}
            placeholder="All years"
            className="w-full sm:w-[135px]"
          />

          <EventSelect
            id="reg-filter-status"
            ariaLabel="Filter by status"
            value={filters.status}
            onChange={(val) => setFilters((f) => ({ ...f, status: val }))}
            options={STATUS_FILTER_OPTIONS}
            placeholder="All statuses"
            className="w-full sm:w-[155px]"
          />
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2">
          <DashboardRefreshButton onClick={triggerRefresh} />

          <a
            href={getEventWorkbookExportUrl("registrations", filters)}
            download
            className="ev-btn-primary inline-flex h-[38px] items-center gap-1.5 rounded-xl px-4 text-xs"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export</span>
          </a>
        </div>
      </div>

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
                        <MarkPresentButton
                          busy={busyId === row.id}
                          onClick={(e) => void handleQuickCheckIn(e, row.id)}
                        />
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
                        <DeleteIconButton
                          label={`Delete registration for ${row.fullName}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(row);
                          }}
                        />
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
