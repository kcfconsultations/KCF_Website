import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Download, Mail } from "lucide-react";
import { DEFAULT_EVENT_EXTRA_FIELDS } from "@kcf/contracts";
import {
  deleteEventRegistration,
  fetchNominations,
  fetchRegistrationDetail,
  getEventWorkbookExportUrl,
  sendMassNominationInvites,
  toggleNomination,
} from "../services/recruitment-client.js";
import DeleteRegistrationDialog from "./DeleteRegistrationDialog.jsx";
import MassInvitePanel from "./MassInvitePanel.jsx";
import StudentDossierModal from "./StudentDossierModal.jsx";
import EventSelect from "../components/EventSelect.jsx";
import {
  DashboardRefreshButton,
  DashboardSearchInput,
  DeleteIconButton,
} from "./DashboardControls.jsx";
import { showEventToast } from "./event-toast.js";
import {
  DOMAIN_FILTER_OPTIONS,
  filterRegistrationsByQuery,
  YEAR_FILTER_OPTIONS,
} from "./dashboard.utils.js";

function NominationListPanel({
  title,
  count,
  emptyText,
  rows,
  loading,
  direction,
  busyId,
  isOffice,
  onInspect,
  onMove,
  onDelete,
}) {
  const isToNominated = direction === "right";
  const MoveIcon = isToNominated ? ArrowRight : ArrowLeft;

  return (
    <div
      data-part={isToNominated ? "nominations-evaluated-list" : "nominations-selected-list"}
      className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)]"
    >
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-[var(--ev-dash-well)] px-4 py-3">
        <h3 className="ev-heading-font text-base font-medium text-[#fafafa]">
          {title}: <span className="tabular-nums text-[#F0EDE5]">{count}</span>
        </h3>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/[0.08] bg-[#121216] text-xs text-[var(--ev-dash-muted)]">
            <tr>
              <th className="px-4 py-2.5 font-medium">Student</th>
              <th className="px-3 py-2.5 font-medium">Domain &amp; Year</th>
              <th className="px-3 py-2.5 font-medium">Avg Score</th>
              <th className="px-3 py-2.5 text-right font-medium" aria-label="Move" />
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {loading && rows.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-10 text-center text-xs text-[var(--ev-dash-muted)]"
                >
                  Loading…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-10 text-center text-xs text-[var(--ev-dash-muted)]"
                >
                  {emptyText}
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const isInvited = row.status === "invited";
                return (
                  <tr
                    key={row.id}
                    onClick={() => void onInspect(row.id)}
                    className="cursor-pointer transition-colors hover:bg-white/[0.03]"
                  >
                    <td className="px-4 py-3">
                      <span className="block font-medium text-[var(--ev-dash-ink)]">
                        {row.fullName}
                      </span>
                      <span className="ev-mono block text-xs text-[#71717a]">
                        {row.rollNo}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="block text-xs font-medium text-[var(--ev-dash-ink)]">
                        {row.domain}
                      </span>
                      <span className="block text-xs text-[var(--ev-dash-muted)]">
                        {row.yearOfStudy}
                      </span>
                    </td>
                    <td className="ev-mono px-3 py-3 text-xs text-[var(--ev-dash-ink)]">
                      {row.evaluationCount > 0 ? (
                        <span>
                          {row.averageMarks}/{row.averageMaxMarks}
                        </span>
                      ) : (
                        <span className="text-[#71717a]">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {isInvited ? (
                          <span className="rounded-md border border-emerald-500/30 bg-emerald-600/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                            Invited
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            aria-label={
                              isToNominated
                                ? `Move ${row.fullName} to Nominated`
                                : `Move ${row.fullName} back to Evaluated`
                            }
                            title={
                              isToNominated
                                ? "Move to Nominated"
                                : "Move back to Evaluated"
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              void onMove(row, isToNominated);
                            }}
                            className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-white/[0.12] bg-white/[0.04] text-[#D4D4D4] transition-all duration-200 disabled:opacity-40 ${
                              isToNominated
                                ? "hover:border-emerald-400/70 hover:bg-emerald-500/20 hover:text-emerald-200 hover:shadow-[0_0_14px_rgba(52,211,153,0.3)]"
                                : "hover:border-[#ED2338]/60 hover:bg-[#ED2338]/15 hover:text-[#fca5a5]"
                            }`}
                          >
                            <MoveIcon className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        {isOffice ? (
                          <DeleteIconButton
                            label={`Delete registration for ${row.fullName}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onDelete(row);
                            }}
                          />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function NominationsTab({
  formSchema = DEFAULT_EVENT_EXTRA_FIELDS,
  isOffice = false,
}) {
  const [filters, setFilters] = useState({ domain: "", year: "" });
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const reqSeqRef = useRef(0);

  // Mass Invite state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteSubject, setInviteSubject] = useState(
    "Congratulations! You have been selected for KCF KIIT",
  );
  const [inviteMessage, setInviteMessage] = useState(
    "We are thrilled to welcome you to Katalyst Consulting Forum (KCF KIIT).\n\nFurther onboarding and orientation details will be shared shortly. Reply to this email if you have any questions.",
  );
  const [sendingInvites, setSendingInvites] = useState(false);

  // Race-safe nominations loader
  useEffect(() => {
    const seq = ++reqSeqRef.current;
    let active = true;
    fetchNominations(filters)
      .then((res) => {
        if (!active || seq !== reqSeqRef.current) return;
        setItems(res.items || []);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || seq !== reqSeqRef.current) return;
        showEventToast({
          type: "error",
          title: "Load failed",
          message: err?.message || "Failed to load nominations",
        });
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, refreshTick]);

  async function handleMove(row, nominate) {
    setBusyId(row.id);
    try {
      await toggleNomination(row.id, nominate);
      showEventToast({
        type: "success",
        title: nominate ? "Nominated" : "Removed from nominated",
        message: row.fullName,
      });
      setRefreshTick((t) => t + 1);
    } catch (err) {
      showEventToast({
        type: "error",
        title: "Update failed",
        message: err?.message || "Could not update nomination",
      });
    } finally {
      setBusyId("");
    }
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

  async function handleSendMassInvite(e) {
    e.preventDefault();
    setSendingInvites(true);
    try {
      const res = await sendMassNominationInvites({
        subject: inviteSubject,
        message: inviteMessage,
      });
      showEventToast({
        type: "success",
        title: "Invites queued",
        message: `${res.queuedCount} nominated student(s)`,
      });
      setInviteOpen(false);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      showEventToast({
        type: "error",
        title: "Invite failed",
        message: err?.message || "Mass invite failed",
      });
    } finally {
      setSendingInvites(false);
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
    setRefreshTick((t) => t + 1);
  }

  const visibleItems = filterRegistrationsByQuery(items, searchQuery);
  const evaluatedRows = visibleItems.filter((r) => r.status === "evaluated");
  const nominatedRows = visibleItems.filter(
    (r) => r.status === "nominated" || r.status === "invited",
  );

  // Mass Invite strictly targets status === "nominated" (uninvited)
  const readyToInviteCount = items.filter(
    (r) => r.status === "nominated" && !r.inviteSentAt,
  ).length;
  const totalNominatedCount = items.filter(
    (r) => r.status === "nominated" || r.status === "invited",
  ).length;

  return (
    <div className="space-y-5">
      {/* Leads Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-5">
        <div>
          <h2 className="ev-heading-font text-lg font-semibold text-[var(--ev-dash-ink)]">
            Nominations
          </h2>
          <div className="mt-1 flex flex-wrap gap-x-4 text-xs text-[var(--ev-dash-muted)]">
            <span>
              Nominated:{" "}
              <strong className="text-[var(--ev-dash-ink)]">
                {totalNominatedCount}
              </strong>
            </span>
            <span>
              Ready to invite:{" "}
              <strong className="text-[#f87171]">{readyToInviteCount}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={getEventWorkbookExportUrl("nominations", filters)}
            download
            className="ev-btn-glass inline-flex h-[38px] items-center gap-1.5 rounded-xl px-4 text-xs"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export</span>
          </a>

          {isOffice ? (
            <button
              type="button"
              onClick={() => setInviteOpen((v) => !v)}
              data-part="mass-invite-trigger"
              className="ev-btn-primary inline-flex h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-5 text-xs"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mass Invite ({readyToInviteCount})</span>
            </button>
          ) : (
            <div className="group relative inline-flex">
              <button
                type="button"
                disabled
                title="Only office mail can send invite"
                data-part="mass-invite-trigger"
                className="inline-flex h-[38px] cursor-not-allowed items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#222226] px-5 text-xs font-medium text-[#71717a]"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mass Invite ({readyToInviteCount})</span>
              </button>
              <span
                role="tooltip"
                className="pointer-events-none absolute top-full right-0 z-30 mt-2 whitespace-nowrap rounded-lg border border-white/[0.12] bg-[#141418] px-2.5 py-1.5 text-[11px] text-[#D4D4D4] opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
              >
                Only office mail can send invite
              </span>
            </div>
          )}
        </div>
      </div>

      {isOffice && inviteOpen ? (
        <MassInvitePanel
          uninvitedNominatedCount={readyToInviteCount}
          inviteSubject={inviteSubject}
          onInviteSubjectChange={setInviteSubject}
          inviteMessage={inviteMessage}
          onInviteMessageChange={setInviteMessage}
          sendingInvites={sendingInvites}
          onCancel={() => setInviteOpen(false)}
          onSubmit={handleSendMassInvite}
        />
      ) : null}

      {/* Filter & Search Row (no status filter) */}
      <div className="flex flex-wrap items-center gap-2.5">
        <DashboardSearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          ariaLabel="Search nominated students"
          className="min-w-[220px] flex-1"
        />

        <EventSelect
          id="nom-filter-domain"
          ariaLabel="Filter nominations by domain"
          value={filters.domain}
          onChange={(val) => setFilters((f) => ({ ...f, domain: val }))}
          options={DOMAIN_FILTER_OPTIONS}
          placeholder="All domains"
          className="w-full sm:w-[190px]"
        />

        <EventSelect
          id="nom-filter-year"
          ariaLabel="Filter nominations by year"
          value={filters.year}
          onChange={(val) => setFilters((f) => ({ ...f, year: val }))}
          options={YEAR_FILTER_OPTIONS}
          placeholder="All years"
          className="w-full sm:w-[135px]"
        />

        <DashboardRefreshButton
          onClick={() => {
            setLoading(true);
            setRefreshTick((t) => t + 1);
          }}
        />
      </div>

      {/* Split Pane: Left = Evaluated, Right = Nominated */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <NominationListPanel
          title="Evaluated"
          count={evaluatedRows.length}
          emptyText={
            searchQuery.trim()
              ? "No evaluated students match your search."
              : "No evaluated students waiting for nomination."
          }
          rows={evaluatedRows}
          loading={loading}
          direction="right"
          busyId={busyId}
          isOffice={isOffice}
          onInspect={handleInspect}
          onMove={handleMove}
          onDelete={setDeleteTarget}
        />

        <NominationListPanel
          title="Nominated"
          count={nominatedRows.length}
          emptyText={
            searchQuery.trim()
              ? "No nominated students match your search."
              : "Move evaluated candidates here using the → arrow."
          }
          rows={nominatedRows}
          loading={loading}
          direction="left"
          busyId={busyId}
          isOffice={isOffice}
          onInspect={handleInspect}
          onMove={handleMove}
          onDelete={setDeleteTarget}
        />
      </div>

      <StudentDossierModal
        open={Boolean(selectedDetail)}
        detail={selectedDetail}
        formSchema={formSchema}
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
