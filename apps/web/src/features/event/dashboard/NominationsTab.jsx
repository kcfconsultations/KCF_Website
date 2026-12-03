import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Mail,
  Trash2,
  Upload,
} from "lucide-react";
import { EVENT_DOMAINS, EVENT_YEARS_OF_STUDY } from "@kcf/contracts";
import {
  deleteEventRegistration,
  fetchNominations,
  getEventCsvExportUrl,
  importNominationsCsv,
  sendMassNominationInvites,
  toggleNomination,
} from "../services/recruitment-client.js";
import CsvImportPanel from "./CsvImportPanel.jsx";
import DeleteRegistrationDialog from "./DeleteRegistrationDialog.jsx";
import MassInvitePanel from "./MassInvitePanel.jsx";
import { StatusPill } from "./StudentDossierModal.jsx";

function parseIdentifiersFromCsvText(rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const tokens = [];
  for (const line of lines) {
    const cells = line
      .split(",")
      .map((c) => c.replace(/^["']+|["']+$/g, "").trim())
      .filter(Boolean);
    for (const cell of cells) {
      if (
        /^(roll_no|rollno|roll|email|short_code|name|full_name|domain|status)$/i.test(
          cell,
        )
      ) {
        continue;
      }
      if (
        cell.includes("@") ||
        /^KCF-26-[A-Z0-9]{4}$/i.test(cell) ||
        /^[A-Z0-9/-]{5,20}$/i.test(cell)
      ) {
        tokens.push(cell);
      }
    }
  }
  return Array.from(new Set(tokens));
}

export default function NominationsTab({ isOffice = false }) {
  const [filters, setFilters] = useState({ domain: "", year: "", status: "" });
  const [refreshTick, setRefreshTick] = useState(0);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [busyId, setBusyId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const reqSeqRef = useRef(0);

  // CSV Import state
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [dryRunResult, setDryRunResult] = useState(null);
  const [importing, setImporting] = useState(false);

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
        setFeedback({
          type: "error",
          text: err?.message || "Failed to load leads nomination list",
        });
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, refreshTick]);

  async function handleToggle(row) {
    const isNominated = row.status === "nominated" || row.status === "invited";
    if (row.status === "invited") return;
    setBusyId(row.id);
    setFeedback({ type: "", text: "" });
    try {
      await toggleNomination(row.id, !isNominated);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setFeedback({ type: "error", text: err?.message || "Could not update nomination" });
    } finally {
      setBusyId("");
    }
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setImportText(text);
    setDryRunResult(null);
  }

  async function handleDryRun() {
    const identifiers = parseIdentifiersFromCsvText(importText);
    if (identifiers.length === 0) {
      setFeedback({
        type: "error",
        text: "No roll numbers, emails, or operative codes found in the CSV input.",
      });
      return;
    }
    setImporting(true);
    setFeedback({ type: "", text: "" });
    try {
      const preview = await importNominationsCsv({ identifiers, dryRun: true });
      setDryRunResult(preview);
    } catch (err) {
      setFeedback({ type: "error", text: err?.message || "CSV preview failed" });
    } finally {
      setImporting(false);
    }
  }

  async function handleCommitImport() {
    const identifiers = parseIdentifiersFromCsvText(importText);
    setImporting(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await importNominationsCsv({ identifiers, dryRun: false });
      setFeedback({
        type: "success",
        text: `Imported ${res.newlyNominatedCount} newly nominated student(s) (${res.alreadyNominatedCount} already nominated, ${res.unmatched.length} unmatched).`,
      });
      setDryRunResult(null);
      setImportText("");
      setImportOpen(false);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setFeedback({ type: "error", text: err?.message || "CSV import failed" });
    } finally {
      setImporting(false);
    }
  }

  async function handleSendMassInvite(e) {
    e.preventDefault();
    setSendingInvites(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await sendMassNominationInvites({
        subject: inviteSubject,
        message: inviteMessage,
      });
      setFeedback({
        type: "success",
        text: `Queued selection emails for ${res.queuedCount} nominated student(s).`,
      });
      setInviteOpen(false);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setFeedback({ type: "error", text: err?.message || "Mass invite failed" });
    } finally {
      setSendingInvites(false);
    }
  }

  async function handleConfirmDelete(reg) {
    await deleteEventRegistration(reg.id);
    setFeedback({
      type: "success",
      text: `Deleted registration for ${reg.fullName} (${reg.rollNo}).`,
    });
    setRefreshTick((t) => t + 1);
  }

  const uninvitedNominatedCount = items.filter(
    (r) => r.status === "nominated" && !r.inviteSentAt,
  ).length;
  const nominatedTotal = items.filter(
    (r) => r.status === "nominated" || r.status === "invited",
  ).length;

  return (
    <div className="space-y-6">
      {/* Leads Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-5">
        <div>
          <h2 className="ev-heading-font text-xl font-medium text-[var(--ev-dash-ink)]">
            Leads Nomination &amp; Mass Invite
          </h2>
          <p className="mt-1 text-sm text-[var(--ev-dash-muted)]">
            Selected list:{" "}
            <strong className="text-[var(--ev-dash-ink)]">{nominatedTotal}</strong>{" "}
            · Ready to invite:{" "}
            <strong className="text-[#f87171]">{uninvitedNominatedCount}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setImportOpen((v) => !v);
              setInviteOpen(false);
            }}
            className="ev-btn-glass inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Import Selected CSV</span>
          </button>

          <a
            href={getEventCsvExportUrl("nominations", filters)}
            download
            className="ev-btn-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Nominated CSV</span>
          </a>

          <button
            type="button"
            onClick={() => {
              setInviteOpen((v) => !v);
              setImportOpen(false);
            }}
            className="ev-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-2 text-xs"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mass Invite ({uninvitedNominatedCount})</span>
          </button>
        </div>
      </div>

      {feedback.text ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 rounded-xl border p-4 text-sm ${
            feedback.type === "error"
              ? "border-red-500/40 bg-red-600/15 text-[#fca5a5]"
              : "border-emerald-500/40 bg-emerald-600/15 text-emerald-300"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {importOpen ? (
        <CsvImportPanel
          importText={importText}
          onImportTextChange={(val) => {
            setImportText(val);
            setDryRunResult(null);
          }}
          onFileUpload={(e) => void handleFileUpload(e)}
          dryRunResult={dryRunResult}
          importing={importing}
          onDryRun={() => void handleDryRun()}
          onCommit={() => void handleCommitImport()}
        />
      ) : null}

      {inviteOpen ? (
        <MassInvitePanel
          uninvitedNominatedCount={uninvitedNominatedCount}
          inviteSubject={inviteSubject}
          onInviteSubjectChange={setInviteSubject}
          inviteMessage={inviteMessage}
          onInviteMessageChange={setInviteMessage}
          sendingInvites={sendingInvites}
          onCancel={() => setInviteOpen(false)}
          onSubmit={handleSendMassInvite}
        />
      ) : null}

      {/* Filter Row */}
      <div className="flex flex-wrap gap-2.5">
        <select
          aria-label="Filter nominations by domain"
          value={filters.domain}
          onChange={(e) => setFilters((f) => ({ ...f, domain: e.target.value }))}
          className="ev-field-input w-auto min-w-[160px]"
        >
          <option value="">All domains</option>
          {EVENT_DOMAINS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter nominations by year"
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
          aria-label="Filter nominations by status"
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          className="ev-field-input w-auto min-w-[150px]"
        >
          <option value="">All statuses</option>
          <option value="evaluated">Evaluated</option>
          <option value="nominated">Nominated</option>
          <option value="invited">Invited</option>
        </select>
      </div>

      {/* Ranked Leads Table */}
      <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/[0.08] bg-[var(--ev-dash-well)] text-xs text-[var(--ev-dash-muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Select</th>
              <th className="px-4 py-3 font-medium">Student</th>
              <th className="px-4 py-3 font-medium">Domain &amp; Year</th>
              <th className="px-4 py-3 font-medium">Avg Score</th>
              <th className="px-4 py-3 font-medium">Proctor Notes</th>
              <th className="px-4 py-3 font-medium">Status</th>
              {isOffice ? (
                <th className="px-4 py-3 text-right font-medium">Delete</th>
              ) : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {loading && items.length === 0 ? (
              <tr>
                <td colSpan={isOffice ? 7 : 6} className="px-4 py-8 text-center text-[var(--ev-dash-muted)]">
                  Loading ranked applicants...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={isOffice ? 7 : 6} className="px-4 py-8 text-center text-[var(--ev-dash-muted)]">
                  No students match these filters yet.
                </td>
              </tr>
            ) : (
              items.map((row) => {
                const selected =
                  row.status === "nominated" || row.status === "invited";
                return (
                  <tr key={row.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={busyId === row.id || row.status === "invited"}
                        aria-label={`Nominate ${row.fullName}`}
                        onChange={() => void handleToggle(row)}
                        className="h-4 w-4 cursor-pointer accent-[#dc2626] disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[var(--ev-dash-ink)]">{row.fullName}</p>
                      <p className="ev-mono text-xs text-[#71717a]">
                        {row.rollNo} · {row.email}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-[var(--ev-dash-ink)]">{row.domain}</p>
                      <p className="text-xs text-[var(--ev-dash-muted)]">{row.yearOfStudy}</p>
                    </td>
                    <td className="ev-mono px-4 py-3.5 text-[var(--ev-dash-ink)]">
                      {row.evaluationCount > 0 ? (
                        <span>
                          {row.averageMarks} / {row.averageMaxMarks}{" "}
                          <span className="text-xs text-[var(--ev-dash-muted)]">
                            ({row.evaluationCount})
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs text-[#71717a]">Not evaluated</span>
                      )}
                    </td>
                    <td className="max-w-xs px-4 py-3.5 text-xs text-[#cbd5e1]">
                      {row.evaluations?.length > 0 ? (
                        row.evaluations.map((ev) => (
                          <p key={ev.id} className="truncate">
                            <strong className="text-[#f87171]">{ev.proctorName}:</strong>{" "}
                            {ev.overallComment || `${ev.totalMarks}/${ev.maxTotalMarks}`}
                          </p>
                        ))
                      ) : (
                        <span className="text-[#71717a]">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusPill status={row.status} />
                    </td>
                    {isOffice ? (
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          aria-label={`Delete registration for ${row.fullName}`}
                          onClick={() => setDeleteTarget(row)}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-red-500/30 bg-red-600/10 text-[#fca5a5] transition-colors hover:bg-red-600/25 hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    ) : null}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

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
