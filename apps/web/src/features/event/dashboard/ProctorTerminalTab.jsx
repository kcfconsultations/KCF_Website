import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  ClipboardCheck,
  ExternalLink,
  Trash2,
} from "lucide-react";
import { containsDisallowedMarkup } from "@kcf/contracts";
import { createRequestId } from "../lib/request-id.js";
import {
  deleteEventRegistration,
  fetchProctorQueue,
  fetchRegistrationDetail,
  lookupRegistrationByCode,
  submitProctorEvaluation,
} from "../services/recruitment-client.js";
import DeleteRegistrationDialog from "./DeleteRegistrationDialog.jsx";
import ProctorRubricForm from "./ProctorRubricForm.jsx";
import QrScannerModal from "./QrScannerModal.jsx";
import { StatusPill } from "./StudentDossierModal.jsx";
import EventSelect from "../components/EventSelect.jsx";
import {
  DashboardRefreshButton,
  DashboardSearchInput,
} from "./DashboardControls.jsx";
import { showEventToast } from "./event-toast.js";
import {
  DOMAIN_FILTER_OPTIONS,
  filterRegistrationsByQuery,
  YEAR_FILTER_OPTIONS,
} from "./dashboard.utils.js";

const TEMPLATE_STORAGE_KEY = "kcf_event_proctor_templates_v1";

function withClientId(row) {
  return {
    clientId: row.clientId || createRequestId(),
    name: row.name ?? "",
    marks: row.marks ?? 0,
    maxMarks: row.maxMarks ?? 10,
    comment: row.comment ?? "",
  };
}

function createDefaultCriteria() {
  return [withClientId({ name: "", marks: 0, maxMarks: 10, comment: "" })];
}

function loadSavedTemplates() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(TEMPLATE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function persistTemplates(templates) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TEMPLATE_STORAGE_KEY, JSON.stringify(templates));
  } catch {
    // Ignore quota errors
  }
}

export default function ProctorTerminalTab({
  actor,
  formSchema = [],
  isOffice = false,
}) {
  const [filters, setFilters] = useState({
    domain: "",
    year: "",
    includeEvaluated: false,
  });
  const [refreshTick, setRefreshTick] = useState(0);
  const [queueSearch, setQueueSearch] = useState("");
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [boardClosing, setBoardClosing] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  // Evaluation form state (Proctored by starts empty and is required)
  const [proctorName, setProctorName] = useState("");
  const [criteria, setCriteria] = useState(() => createDefaultCriteria());
  const [overallComment, setOverallComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Local criteria templates
  const [templates, setTemplates] = useState(() => loadSavedTemplates());
  const [templateName, setTemplateName] = useState("");
  const reqSeqRef = useRef(0);
  const closeTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // Race-safe queue loader
  useEffect(() => {
    const seq = ++reqSeqRef.current;
    let active = true;
    fetchProctorQueue(filters)
      .then((res) => {
        if (!active || seq !== reqSeqRef.current) return;
        setQueue(res.items || []);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || seq !== reqSeqRef.current) return;
        showEventToast({
          type: "error",
          title: "Load failed",
          message: err?.message || "Failed to load queue",
        });
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, refreshTick]);

  function applySelectedStudentDetail(detail) {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setBoardClosing(false);
    setSelectedDetail(detail);
    const existing = detail.evaluations?.find(
      (e) => e.proctorUserId === actor?.id,
    );
    if (existing) {
      setProctorName(existing.proctorName);
      setCriteria(existing.criteria.map((c) => withClientId(c)));
      setOverallComment(existing.overallComment || "");
    } else {
      setProctorName("");
      setCriteria((prev) =>
        prev.map((c) => ({ ...c, marks: 0, comment: "" })),
      );
      setOverallComment("");
    }
  }

  async function selectStudent(id) {
    try {
      const detail = await fetchRegistrationDetail(id);
      applySelectedStudentDetail(detail);
    } catch (err) {
      showEventToast({
        type: "error",
        title: "Load failed",
        message: err?.message || "Could not load student",
      });
    }
  }

  async function handleQrDetected(code) {
    setScannerOpen(false);
    try {
      const res = await lookupRegistrationByCode(code);
      applySelectedStudentDetail(res);
    } catch (err) {
      showEventToast({
        type: "error",
        title: "Lookup failed",
        message: err?.message || "Student not found",
      });
    }
  }

  function updateCriterion(clientId, field, value) {
    setCriteria((prev) =>
      prev.map((row) => {
        if (row.clientId !== clientId) return row;
        if (field === "marks") {
          const digits = String(value ?? "")
            .replace(/\D/g, "")
            .replace(/^0+(?=\d)/, "");
          if (digits === "") return { ...row, marks: "" };
          const max = Math.max(0, Number(row.maxMarks) || 0);
          const clamped = Math.min(Math.max(0, Number(digits)), max);
          return { ...row, marks: clamped };
        }
        if (field === "maxMarks") {
          const digits = String(value ?? "")
            .replace(/\D/g, "")
            .replace(/^0+(?=\d)/, "");
          if (digits === "") return { ...row, maxMarks: "" };
          const nextMax = Math.min(100, Math.max(1, Number(digits)));
          const nextMarks =
            row.marks === "" ? "" : Math.min(Number(row.marks) || 0, nextMax);
          return { ...row, maxMarks: nextMax, marks: nextMarks };
        }
        return { ...row, [field]: value };
      }),
    );
  }

  function removeCriterion(clientId) {
    setCriteria((prev) => prev.filter((row) => row.clientId !== clientId));
  }

  function handleSaveTemplate() {
    const clean = templateName.trim();
    if (!clean) return;
    // Silently prune any unnamed criteria (marks changes do not matter)
    const namedCriteria = criteria.filter(
      (c) => String(c.name || "").trim().length > 0,
    );
    if (namedCriteria.length === 0) return;

    const next = [
      ...templates.filter((t) => t.name.toLowerCase() !== clean.toLowerCase()),
      {
        name: clean,
        criteria: namedCriteria.map((c) => ({
          name: c.name.trim(),
          marks: 0,
          maxMarks: Number(c.maxMarks) || 10,
          comment: "",
        })),
      },
    ];
    setTemplates(next);
    persistTemplates(next);
    setTemplateName("");
    showEventToast({
      type: "success",
      title: "Template saved",
      message: clean,
    });
  }

  function handleApplyTemplate(tpl) {
    setCriteria(
      tpl.criteria.map((c) => withClientId({ ...c, marks: 0, comment: "" })),
    );
  }

  function handleDeleteTemplate(name) {
    const next = templates.filter((t) => t.name !== name);
    setTemplates(next);
    persistTemplates(next);
  }

  const namedCriteria = criteria.filter(
    (c) => String(c.name || "").trim().length > 0,
  );
  const canSubmit =
    proctorName.trim().length >= 2 && namedCriteria.length > 0;
  const liveTotal = namedCriteria.reduce(
    (sum, c) => sum + (Number(c.marks) || 0),
    0,
  );
  const liveMax = namedCriteria.reduce(
    (sum, c) => sum + (Number(c.maxMarks) || 0),
    0,
  );

  function handleSubmitEvaluation(e) {
    e.preventDefault();
    if (!selectedDetail?.registration || submitting || !canSubmit) return;
    if (containsDisallowedMarkup(proctorName)) {
      showEventToast({
        type: "error",
        title: "Invalid proctor name",
        message: "Proctor name must be plain text.",
      });
      return;
    }
    if (overallComment && containsDisallowedMarkup(overallComment)) {
      showEventToast({
        type: "error",
        title: "Invalid comment",
        message: "Overall comment must be plain text without HTML.",
      });
      return;
    }
    for (const c of namedCriteria) {
      const marks = Number(c.marks) || 0;
      const maxMarks = Number(c.maxMarks) || 0;
      if (maxMarks < 1 || maxMarks > 100 || marks < 0 || marks > maxMarks) {
        showEventToast({
          type: "error",
          title: "Invalid marks",
          message: `"${c.name.trim()}" marks must be between 0 and max marks (1–100).`,
        });
        return;
      }
      if (
        containsDisallowedMarkup(c.name) ||
        (c.comment && containsDisallowedMarkup(c.comment))
      ) {
        showEventToast({
          type: "error",
          title: "Invalid criterion text",
          message: "Criteria names and comments must be plain text.",
        });
        return;
      }
    }
    setConfirmSubmitOpen(true);
  }

  async function handleConfirmSubmitEvaluation() {
    if (!selectedDetail?.registration || submitting || !canSubmit) return;
    const submittedName = selectedDetail.registration.fullName;
    const submittedId = selectedDetail.registration.id;
    setSubmitting(true);
    try {
      await submitProctorEvaluation(submittedId, {
        proctorName: proctorName.trim(),
        criteria: namedCriteria.map((c) => ({
          name: c.name.trim(),
          marks: Number(c.marks) || 0,
          maxMarks: Number(c.maxMarks) || 10,
          comment: c.comment || "",
        })),
        overallComment,
      });
      setConfirmSubmitOpen(false);
      showEventToast({
        type: "success",
        title: "Evaluation saved",
        message: `${submittedName} (${liveTotal}/${liveMax})`,
      });
      setRefreshTick((t) => t + 1);
      setBoardClosing(true);
      closeTimerRef.current = setTimeout(() => {
        setSelectedDetail(null);
        setBoardClosing(false);
        closeTimerRef.current = null;
      }, 260);
    } catch (err) {
      setConfirmSubmitOpen(false);
      showEventToast({
        type: "error",
        title: "Save failed",
        message: err?.message || "Failed to submit evaluation",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete(target) {
    await deleteEventRegistration(target.id);
    if (selectedDetail?.registration?.id === target.id) {
      setSelectedDetail(null);
    }
    showEventToast({
      type: "success",
      title: "Registration deleted",
      message: `${target.fullName} (${target.rollNo})`,
    });
    setRefreshTick((t) => t + 1);
  }

  function triggerRefresh() {
    setLoading(true);
    setRefreshTick((t) => t + 1);
  }

  const normalizedSearch = queueSearch.trim().toLowerCase();
  const visibleQueue = filterRegistrationsByQuery(queue, queueSearch);

  const reg = selectedDetail?.registration;
  const labelMap = new Map(formSchema.map((f) => [f.key, f]));

  return (
    <div className="space-y-5">
      {/* Toolbar: Filters, Refresh & QR Scan */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <EventSelect
            id="proctor-filter-domain"
            ariaLabel="Filter queue by domain"
            value={filters.domain}
            onChange={(val) => setFilters((f) => ({ ...f, domain: val }))}
            options={DOMAIN_FILTER_OPTIONS}
            placeholder="All domains"
            className="w-full sm:w-[190px]"
          />

          <EventSelect
            id="proctor-filter-year"
            ariaLabel="Filter queue by year"
            value={filters.year}
            onChange={(val) => setFilters((f) => ({ ...f, year: val }))}
            options={YEAR_FILTER_OPTIONS}
            placeholder="All years"
            className="w-full sm:w-[135px]"
          />

          <button
            type="button"
            role="switch"
            aria-checked={filters.includeEvaluated}
            onClick={() =>
              setFilters((f) => ({
                ...f,
                includeEvaluated: !f.includeEvaluated,
              }))
            }
            className={`inline-flex h-[38px] cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 text-xs transition-colors ${
              filters.includeEvaluated
                ? "border-[#ED2338]/50 bg-[#ED2338]/12 text-[#F0EDE5]"
                : "border-white/[0.1] bg-[#111111] text-[#cbd5e1] hover:border-white/[0.2]"
            }`}
          >
            <span
              aria-hidden="true"
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-200 ${
                filters.includeEvaluated
                  ? "border-[#ED2338]/60 bg-[#ED2338]"
                  : "border-white/[0.14] bg-[#222228]"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  filters.includeEvaluated ? "translate-x-4" : "translate-x-0.5"
                }`}
              />
            </span>
            <span>Include already evaluated</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DashboardRefreshButton onClick={triggerRefresh} />

          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="ev-btn-primary inline-flex h-[38px] cursor-pointer items-center gap-2 rounded-xl px-4 text-xs"
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scan Student QR</span>
          </button>
        </div>
      </div>

      {/* Split Workspace: Being Evaluated Queue + Proctor Form */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Queue */}
        <div className="flex flex-col rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-4 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="ev-heading-font text-base font-medium text-[var(--ev-dash-ink)]">
              Being Evaluated
            </h2>
            <span className="ev-mono rounded-md border border-white/10 bg-[#18181D] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#F0EDE5]">
              {visibleQueue.length}
            </span>
          </div>

          {/* In-Queue Search (respects active top filters) */}
          <DashboardSearchInput
            value={queueSearch}
            onChange={setQueueSearch}
            ariaLabel="Search being evaluated students"
            className="mb-3"
          />

          <div className="max-h-[600px] space-y-2 overflow-y-auto pr-1">
            {loading && queue.length === 0 ? (
              <div className="py-10 text-center text-xs text-[var(--ev-dash-muted)]">
                Loading queue…
              </div>
            ) : visibleQueue.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.08] bg-[#0B0B0E]/60 px-4 py-10 text-center text-xs leading-relaxed text-[var(--ev-dash-muted)]">
                {normalizedSearch
                  ? "No matching students in the current filtered queue."
                  : "No students waiting in this view. Scan a QR or check in students at the Attendance Desk."}
              </div>
            ) : (
              visibleQueue.map((item) => {
                const active = reg?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void selectStudent(item.id)}
                    className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? "border-red-500/50 bg-red-600/15"
                        : "border-white/[0.07] bg-[var(--ev-dash-well)] hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block truncate text-sm font-medium text-[var(--ev-dash-ink)]">
                          {item.fullName}
                        </span>
                        <span className="ev-mono mt-0.5 block text-xs text-[var(--ev-dash-muted)]">
                          {item.rollNo} · {item.yearOfStudy}
                        </span>
                      </div>
                      <StatusPill status={item.status} />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="text-[#f87171]">{item.domain}</span>
                      {item.evaluationCount > 0 ? (
                        <span className="ev-mono text-[#cbd5e1]">
                          Avg {item.averageMarks}/{item.averageMaxMarks} ({item.evaluationCount})
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Panel: Student Details + Evaluation Rubric */}
        <div className="space-y-5 lg:col-span-8">
          {!reg ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.09] bg-[var(--ev-dash-surface)] px-8 py-16 text-center">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.08] bg-[#17171C] text-[#94a3b8]">
                <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="ev-heading-font text-base font-medium text-[#F0EDE5]">
                No student selected
              </span>
              <span className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--ev-dash-muted)]">
                Select a student from the queue or scan a QR pass.
              </span>
            </div>
          ) : (
            <div
              className={`space-y-5 transition-all duration-300 ease-out ${
                boardClosing
                  ? "pointer-events-none translate-y-2 scale-[0.985] opacity-0"
                  : "translate-y-0 scale-100 opacity-100"
              }`}
            >
              {/* Student Dossier Summary */}
              <div className="rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="ev-heading-font text-2xl font-semibold text-[var(--ev-dash-ink)]">
                      {reg.fullName}
                    </h3>
                    <p className="ev-mono mt-1 text-xs text-[var(--ev-dash-muted)]">
                      {reg.rollNo} · {reg.yearOfStudy} ·{" "}
                      <span className="text-[#f87171]">{reg.domain}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={reg.status} />
                    {isOffice ? (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(reg)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-red-500/35 bg-red-600/12 px-3 py-1 text-xs font-medium text-[#fca5a5] transition-colors hover:bg-red-600/25 hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(() => {
                    const extras = reg.extraFields || {};
                    const orderedKeys = [
                      ...formSchema.map((f) => f.key),
                      ...Object.keys(extras).filter((k) => !labelMap.has(k)),
                    ];
                    return orderedKeys.map((key) => {
                      const def = labelMap.get(key);
                      const rawVal = extras[key];
                      const val =
                        typeof rawVal === "string" ? rawVal.trim() : rawVal;
                      const isUrl =
                        typeof val === "string" && val.startsWith("https://");
                      return (
                        <div
                          key={key}
                          className="rounded-xl border border-white/[0.06] bg-[var(--ev-dash-well)] p-3 text-xs"
                        >
                          <span className="block font-medium text-[var(--ev-dash-muted)]">
                            {def?.label || key}
                          </span>
                          {!val ? (
                            <span className="mt-1 block italic text-[#52525b]">
                              not responded
                            </span>
                          ) : isUrl ? (
                            <a
                              href={val}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-flex items-center gap-1 break-all text-[#f87171] underline"
                            >
                              <span>Open Drive Link</span>
                              <ExternalLink
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </a>
                          ) : (
                            <span className="mt-1 block whitespace-pre-wrap text-[var(--ev-dash-ink)]">
                              {val}
                            </span>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              <ProctorRubricForm
                proctorName={proctorName}
                onProctorNameChange={setProctorName}
                liveTotal={liveTotal}
                liveMax={liveMax}
                templates={templates}
                templateName={templateName}
                onTemplateNameChange={setTemplateName}
                onSaveTemplate={handleSaveTemplate}
                onApplyTemplate={handleApplyTemplate}
                onDeleteTemplate={handleDeleteTemplate}
                criteria={criteria}
                onAddCriterion={() =>
                  setCriteria((prev) => [...prev, withClientId({})])
                }
                onUpdateCriterion={updateCriterion}
                onRemoveCriterion={removeCriterion}
                overallComment={overallComment}
                onOverallCommentChange={setOverallComment}
                canSubmit={canSubmit}
                submitting={submitting}
                onSubmit={handleSubmitEvaluation}
              />
            </div>
          )}
        </div>
      </div>

      {/* Minimalist Submit Confirmation Window */}
      {confirmSubmitOpen && reg ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="proctor-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Close confirmation"
            disabled={submitting}
            onClick={() => setConfirmSubmitOpen(false)}
            className="fixed inset-0 cursor-default bg-black/70 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-xs rounded-2xl border border-white/[0.12] bg-[#141418] p-5 text-center shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
            <h3
              id="proctor-confirm-title"
              className="ev-heading-font text-lg font-semibold text-[#F0EDE5]"
            >
              Send report?
            </h3>
            <span className="mt-1.5 block text-xs text-[#94a3b8]">
              {reg.fullName} ·{" "}
              <strong className="ev-mono text-[#F0EDE5]">
                {liveTotal}/{liveMax}
              </strong>
            </span>
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmSubmitOpen(false)}
                className="ev-btn-glass flex-1 cursor-pointer rounded-xl py-2 text-xs disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirmSubmitEvaluation()}
                className="ev-btn-primary flex-1 cursor-pointer rounded-xl py-2 text-xs disabled:opacity-50"
              >
                {submitting ? "Sending…" : "Send"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => void handleQrDetected(code)}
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
