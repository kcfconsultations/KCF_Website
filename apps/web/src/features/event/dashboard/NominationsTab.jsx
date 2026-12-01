import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  Mail,
  Send,
  Upload,
} from "lucide-react";
import { EVENT_DOMAINS, EVENT_YEARS_OF_STUDY } from "@kcf/contracts";
import {
  fetchNominations,
  getEventCsvExportUrl,
  importNominationsCsv,
  sendMassNominationInvites,
  toggleNomination,
} from "../services/recruitment-client.js";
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
      // Skip common CSV headers
      if (
        /^(roll_no|rollno|roll|email|short_code|name|full_name|domain|status)$/i.test(
          cell,
        )
      ) {
        continue;
      }
      // Keep roll numbers, emails, or KCF short codes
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

export default function NominationsTab() {
  const [filters, setFilters] = useState({ domain: "", year: "", status: "" });
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [busyId, setBusyId] = useState("");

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

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchNominations(filters);
      setItems(res.items || []);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err?.message || "Failed to load leads nomination list",
      });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleToggle(row) {
    const isNominated = row.status === "nominated" || row.status === "invited";
    if (row.status === "invited") return;
    setBusyId(row.id);
    setFeedback({ type: "", text: "" });
    try {
      await toggleNomination(row.id, !isNominated);
      await load();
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
      await load();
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
      await load();
    } catch (err) {
      setFeedback({ type: "error", text: err?.message || "Mass invite failed" });
    } finally {
      setSendingInvites(false);
    }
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#111115] p-5">
        <div>
          <h2 className="ev-heading-font text-xl font-medium text-[#fafafa]">
            Leads Nomination &amp; Mass Invite
          </h2>
          <p className="mt-1 text-sm text-[#94a3b8]">
            Selected list: <strong className="text-[#fafafa]">{nominatedTotal}</strong>{" "}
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
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {/* CSV Import Panel with Dry-Run Preview */}
      {importOpen ? (
        <div className="space-y-4 rounded-2xl border border-white/[0.1] bg-[#111115] p-6">
          <h3 className="ev-heading-font text-lg font-medium text-[#fafafa]">
            Import Selected Students (CSV Fallback)
          </h3>
          <p className="text-sm text-[#94a3b8]">
            Upload a CSV exported from Excel/Sheets or paste Roll Numbers / Emails below.
            Always preview with Dry-Run before committing.
          </p>

          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => void handleFileUpload(e)}
            className="block text-sm text-[#cbd5e1] file:mr-3 file:rounded-full file:border file:border-white/15 file:bg-white/5 file:px-4 file:py-1.5 file:text-xs file:text-[#fafafa]"
          />

          <textarea
            rows={4}
            value={importText}
            onChange={(e) => {
              setImportText(e.target.value);
              setDryRunResult(null);
            }}
            placeholder="Paste CSV rows or roll numbers / emails (one per line)..."
            className="ev-field-input ev-mono text-xs"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={importing}
              onClick={() => void handleDryRun()}
              className="ev-btn-glass cursor-pointer rounded-full px-4 py-2 text-xs"
            >
              {importing ? "Checking..." : "Preview Dry-Run"}
            </button>

            {dryRunResult ? (
              <button
                type="button"
                disabled={importing || dryRunResult.toNominateCount === 0}
                onClick={() => void handleCommitImport()}
                className="ev-btn-primary cursor-pointer rounded-full px-5 py-2 text-xs disabled:opacity-50"
              >
                Confirm &amp; Nominate {dryRunResult.toNominateCount} Student(s)
              </button>
            ) : null}
          </div>

          {dryRunResult ? (
            <div className="rounded-xl border border-white/10 bg-[#09090d] p-4 text-xs text-[#cbd5e1]">
              <p>
                Matched: <strong>{dryRunResult.matchedCount}</strong> · Newly nominated:{" "}
                <strong className="text-emerald-300">{dryRunResult.toNominateCount}</strong> ·
                Already nominated: <strong>{dryRunResult.alreadyNominatedCount}</strong> ·
                Unmatched: <strong className="text-[#f87171]">{dryRunResult.unmatched.length}</strong>
              </p>
              {dryRunResult.unmatched.length > 0 ? (
                <p className="mt-2 text-[#fca5a5]">
                  Unmatched tokens: {dryRunResult.unmatched.join(", ")}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Mass Invite Panel */}
      {inviteOpen ? (
        <form
          onSubmit={handleSendMassInvite}
          className="space-y-4 rounded-2xl border border-red-500/35 bg-[#111115] p-6"
        >
          <h3 className="ev-heading-font text-lg font-medium text-[#fafafa]">
            Send Selection Emails to Nominated Students
          </h3>
          <p className="text-sm text-[#94a3b8]">
            Queues idempotent selection emails via KCF&apos;s Gmail outbox for{" "}
            <strong className="text-[#fafafa]">{uninvitedNominatedCount}</strong>{" "}
            uninvited nominated student(s). Already-invited students are automatically skipped.
          </p>

          <div>
            <label htmlFor="mass-invite-subject" className="mb-1 block text-xs font-medium text-[#cbd5e1]">
              Email Subject *
            </label>
            <input
              id="mass-invite-subject"
              type="text"
              required
              minLength={3}
              value={inviteSubject}
              onChange={(e) => setInviteSubject(e.target.value)}
              className="ev-field-input"
            />
          </div>

          <div>
            <label htmlFor="mass-invite-message" className="mb-1 block text-xs font-medium text-[#cbd5e1]">
              Selection Email Message *
            </label>
            <textarea
              id="mass-invite-message"
              rows={5}
              required
              minLength={10}
              value={inviteMessage}
              onChange={(e) => setInviteMessage(e.target.value)}
              className="ev-field-input"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="ev-btn-glass cursor-pointer rounded-full px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sendingInvites || uninvitedNominatedCount === 0}
              className="ev-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2 text-sm disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>
                {sendingInvites
                  ? "Queueing..."
                  : `Queue ${uninvitedNominatedCount} Selection Email(s)`}
              </span>
            </button>
          </div>
        </form>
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
      <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#111115]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/[0.08] bg-[#0b0b0f] text-xs text-[#94a3b8]">
            <tr>
              <th className="px-4 py-3 font-medium">Select</th>
              <th className="px-4 py-3 font-medium">Student</th>
              <th className="px-4 py-3 font-medium">Domain &amp; Year</th>
              <th className="px-4 py-3 font-medium">Avg Score</th>
              <th className="px-4 py-3 font-medium">Proctor Notes</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {loading && items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#94a3b8]">
                  Loading ranked applicants...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#94a3b8]">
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
                      <p className="font-medium text-[#fafafa]">{row.fullName}</p>
                      <p className="ev-mono text-xs text-[#71717a]">
                        {row.rollNo} · {row.email}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-[#fafafa]">{row.domain}</p>
                      <p className="text-xs text-[#94a3b8]">{row.yearOfStudy}</p>
                    </td>
                    <td className="ev-mono px-4 py-3.5 text-[#fafafa]">
                      {row.evaluationCount > 0 ? (
                        <span>
                          {row.averageMarks} / {row.averageMaxMarks}{" "}
                          <span className="text-xs text-[#94a3b8]">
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
