import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Download,
  ExternalLink,
  Trash2,
} from "lucide-react";
import { EVENT_DOMAINS, EVENT_YEARS_OF_STUDY } from "@kcf/contracts";
import { createRequestId } from "../lib/request-id.js";
import {
  deleteEventRegistration,
  fetchProctorQueue,
  fetchRegistrationDetail,
  getEventCsvExportUrl,
  lookupRegistrationByCode,
  submitProctorEvaluation,
} from "../services/recruitment-client.js";
import DeleteRegistrationDialog from "./DeleteRegistrationDialog.jsx";
import ProctorRubricForm from "./ProctorRubricForm.jsx";
import QrScannerModal from "./QrScannerModal.jsx";
import { StatusPill } from "./StudentDossierModal.jsx";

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
  return [
    withClientId({ name: "Problem Solving & Structure", marks: 0, maxMarks: 10, comment: "" }),
    withClientId({ name: "Domain Depth & Curiosity", marks: 0, maxMarks: 10, comment: "" }),
    withClientId({ name: "Communication & Clarity", marks: 0, maxMarks: 10, comment: "" }),
    withClientId({ name: "Culture Fit & Ownership", marks: 0, maxMarks: 10, comment: "" }),
  ];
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
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  // Evaluation form state
  const [proctorName, setProctorName] = useState(actor?.name || actor?.email || "");
  const [criteria, setCriteria] = useState(() => createDefaultCriteria());
  const [overallComment, setOverallComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  // Local criteria templates
  const [templates, setTemplates] = useState(() => loadSavedTemplates());
  const [templateName, setTemplateName] = useState("");
  const reqSeqRef = useRef(0);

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
        setFeedback({ type: "error", text: err?.message || "Failed to load queue" });
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, refreshTick]);

  function applySelectedStudentDetail(detail) {
    setSelectedDetail(detail);
    const existing = detail.evaluations?.find(
      (e) => e.proctorUserId === actor?.id,
    );
    if (existing) {
      setProctorName(existing.proctorName);
      setCriteria(existing.criteria.map((c) => withClientId(c)));
      setOverallComment(existing.overallComment || "");
    } else {
      setCriteria((prev) =>
        prev.map((c) => ({ ...c, marks: 0, comment: "" })),
      );
      setOverallComment("");
    }
  }

  async function selectStudent(id) {
    setFeedback({ type: "", text: "" });
    try {
      const detail = await fetchRegistrationDetail(id);
      applySelectedStudentDetail(detail);
    } catch (err) {
      setFeedback({ type: "error", text: err?.message || "Could not load student" });
    }
  }

  async function handleQrDetected(code) {
    setScannerOpen(false);
    setFeedback({ type: "", text: "" });
    try {
      const res = await lookupRegistrationByCode(code);
      applySelectedStudentDetail(res);
    } catch (err) {
      setFeedback({ type: "error", text: err?.message || "Student not found" });
    }
  }

  function updateCriterion(clientId, field, value) {
    setCriteria((prev) =>
      prev.map((row) =>
        row.clientId === clientId ? { ...row, [field]: value } : row,
      ),
    );
  }

  function removeCriterion(clientId) {
    setCriteria((prev) => prev.filter((row) => row.clientId !== clientId));
  }

  function handleSaveTemplate() {
    const clean = templateName.trim();
    if (!clean) return;
    const next = [
      ...templates.filter((t) => t.name.toLowerCase() !== clean.toLowerCase()),
      {
        name: clean,
        criteria: criteria.map((c) => ({
          name: c.name,
          marks: 0,
          maxMarks: Number(c.maxMarks) || 10,
          comment: "",
        })),
      },
    ];
    setTemplates(next);
    persistTemplates(next);
    setTemplateName("");
    setFeedback({ type: "success", text: `Saved local template "${clean}".` });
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

  const liveTotal = criteria.reduce((sum, c) => sum + (Number(c.marks) || 0), 0);
  const liveMax = criteria.reduce((sum, c) => sum + (Number(c.maxMarks) || 0), 0);

  async function handleSubmitEvaluation(e) {
    e.preventDefault();
    if (!selectedDetail?.registration) return;
    setSubmitting(true);
    setFeedback({ type: "", text: "" });
    try {
      await submitProctorEvaluation(selectedDetail.registration.id, {
        proctorName,
        criteria: criteria.map((c) => ({
          name: c.name,
          marks: Number(c.marks) || 0,
          maxMarks: Number(c.maxMarks) || 10,
          comment: c.comment || "",
        })),
        overallComment,
      });
      setFeedback({
        type: "success",
        text: `Evaluation submitted for ${selectedDetail.registration.fullName} (${liveTotal}/${liveMax}) and sent to Leads.`,
      });
      setRefreshTick((t) => t + 1);
      await selectStudent(selectedDetail.registration.id);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err?.message || "Failed to submit evaluation",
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
    setFeedback({
      type: "success",
      text: `Deleted registration for ${target.fullName} (${target.rollNo}).`,
    });
    setRefreshTick((t) => t + 1);
  }

  const reg = selectedDetail?.registration;
  const labelMap = new Map(formSchema.map((f) => [f.key, f]));

  return (
    <div className="space-y-5">
      {/* Toolbar: Views, QR Scan & CSV Export */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter queue by domain"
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
            aria-label="Filter queue by year"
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

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/10 bg-[var(--ev-dash-well)] px-3.5 py-2 text-xs text-[#cbd5e1]">
            <input
              type="checkbox"
              checked={filters.includeEvaluated}
              onChange={(e) =>
                setFilters((f) => ({ ...f, includeEvaluated: e.target.checked }))
              }
              className="accent-[#dc2626]"
            />
            <span>Include already evaluated</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="ev-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs"
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scan Student QR</span>
          </button>

          <a
            href={getEventCsvExportUrl("evaluations", filters)}
            download
            className="ev-btn-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Evaluations CSV</span>
          </a>
        </div>
      </div>

      {/* Split Workspace: Being Evaluated Queue + Proctor Form */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Queue */}
        <div className="rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-4 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="ev-heading-font text-base font-medium text-[var(--ev-dash-ink)]">
              Being Evaluated ({queue.length})
            </h2>
          </div>

          <div className="max-h-[640px] space-y-2 overflow-y-auto pr-1">
            {loading && queue.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--ev-dash-muted)]">
                Loading queue...
              </p>
            ) : queue.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--ev-dash-muted)]">
                No students waiting in this view. Scan a QR or check in students at the Attendance Desk.
              </p>
            ) : (
              queue.map((item) => {
                const active = reg?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void selectStudent(item.id)}
                    className={`w-full cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                      active
                        ? "border-red-500/50 bg-red-600/15"
                        : "border-white/[0.07] bg-[var(--ev-dash-well)] hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-[var(--ev-dash-ink)]">{item.fullName}</p>
                        <p className="ev-mono text-xs text-[var(--ev-dash-muted)]">
                          {item.rollNo} · {item.yearOfStudy}
                        </p>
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

          {!reg ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-12 text-center text-[var(--ev-dash-muted)]">
              Select a student from the queue or scan their QR pass to open the Proctor Terminal.
            </div>
          ) : (
            <>
              {/* Student Dossier Summary */}
              <div className="rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="ev-heading-font text-2xl font-semibold text-[var(--ev-dash-ink)]">
                      {reg.fullName}
                    </h3>
                    <p className="ev-mono mt-1 text-xs text-[var(--ev-dash-muted)]">
                      {reg.rollNo} · {reg.shortCode} · {reg.yearOfStudy} ·{" "}
                      <span className="text-[#f87171]">{reg.domain}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={reg.status} />
                    {isOffice ? (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(reg)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-500/35 bg-red-600/12 px-3 py-1 text-xs font-medium text-[#fca5a5] transition-colors hover:bg-red-600/25 hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {Object.entries(reg.extraFields || {}).map(([key, val]) => {
                    if (!val) return null;
                    const def = labelMap.get(key);
                    const isUrl = typeof val === "string" && val.startsWith("https://");
                    return (
                      <div
                        key={key}
                        className="rounded-xl border border-white/[0.06] bg-[var(--ev-dash-well)] p-3 text-xs"
                      >
                        <p className="font-medium text-[var(--ev-dash-muted)]">{def?.label || key}</p>
                        {isUrl ? (
                          <a
                            href={val}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-flex items-center gap-1 break-all text-[#f87171] underline"
                          >
                            <span>Open Drive Link</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          <p className="mt-1 whitespace-pre-wrap text-[var(--ev-dash-ink)]">{val}</p>
                        )}
                      </div>
                    );
                  })}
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
                submitting={submitting}
                onSubmit={handleSubmitEvaluation}
              />
            </>
          )}
        </div>
      </div>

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
