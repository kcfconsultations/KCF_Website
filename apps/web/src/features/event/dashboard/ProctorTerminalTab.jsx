import React, { useCallback, useEffect, useState } from "react";
import {
  BookmarkPlus,
  Camera,
  CheckCircle2,
  Download,
  ExternalLink,
  Plus,
  Trash2,
} from "lucide-react";
import { EVENT_DOMAINS, EVENT_YEARS_OF_STUDY } from "@kcf/contracts";
import {
  fetchProctorQueue,
  fetchRegistrationDetail,
  getEventCsvExportUrl,
  lookupRegistrationByCode,
  submitProctorEvaluation,
} from "../services/recruitment-client.js";
import QrScannerModal from "./QrScannerModal.jsx";
import { StatusPill } from "./StudentDossierModal.jsx";

const TEMPLATE_STORAGE_KEY = "kcf_event_proctor_templates_v1";

const DEFAULT_CRITERIA = [
  { name: "Problem Solving & Structure", marks: 0, maxMarks: 10, comment: "" },
  { name: "Domain Depth & Curiosity", marks: 0, maxMarks: 10, comment: "" },
  { name: "Communication & Clarity", marks: 0, maxMarks: 10, comment: "" },
  { name: "Culture Fit & Ownership", marks: 0, maxMarks: 10, comment: "" },
];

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

export default function ProctorTerminalTab({ actor, formSchema = [] }) {
  const [filters, setFilters] = useState({
    domain: "",
    year: "",
    includeEvaluated: false,
  });
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  // Evaluation form state
  const [proctorName, setProctorName] = useState(actor?.name || actor?.email || "");
  const [criteria, setCriteria] = useState(DEFAULT_CRITERIA);
  const [overallComment, setOverallComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  // Local criteria templates
  const [templates, setTemplates] = useState(() => loadSavedTemplates());
  const [templateName, setTemplateName] = useState("");

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchProctorQueue(filters);
      setQueue(res.items || []);
    } catch (err) {
      setFeedback({ type: "error", text: err?.message || "Failed to load queue" });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  async function selectStudent(id) {
    setFeedback({ type: "", text: "" });
    try {
      const detail = await fetchRegistrationDetail(id);
      setSelectedDetail(detail);
      // Pre-fill if current proctor already evaluated this student
      const existing = detail.evaluations?.find(
        (e) => e.proctorUserId === actor?.id,
      );
      if (existing) {
        setProctorName(existing.proctorName);
        setCriteria(existing.criteria.map((c) => ({ ...c })));
        setOverallComment(existing.overallComment || "");
      } else {
        setCriteria((prev) => prev.map((c) => ({ ...c, marks: 0, comment: "" })));
        setOverallComment("");
      }
    } catch (err) {
      setFeedback({ type: "error", text: err?.message || "Could not load student" });
    }
  }

  async function handleQrDetected(code) {
    setScannerOpen(false);
    setFeedback({ type: "", text: "" });
    try {
      const res = await lookupRegistrationByCode(code);
      setSelectedDetail(res);
      const existing = res.evaluations?.find(
        (e) => e.proctorUserId === actor?.id,
      );
      if (existing) {
        setProctorName(existing.proctorName);
        setCriteria(existing.criteria.map((c) => ({ ...c })));
        setOverallComment(existing.overallComment || "");
      } else {
        setCriteria((prev) => prev.map((c) => ({ ...c, marks: 0, comment: "" })));
        setOverallComment("");
      }
    } catch (err) {
      setFeedback({ type: "error", text: err?.message || "Student not found" });
    }
  }

  function updateCriterion(index, field, value) {
    setCriteria((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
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
    setCriteria(tpl.criteria.map((c) => ({ ...c, marks: 0, comment: "" })));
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
      await Promise.all([
        loadQueue(),
        selectStudent(selectedDetail.registration.id),
      ]);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err?.message || "Failed to submit evaluation",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const reg = selectedDetail?.registration;
  const labelMap = new Map(formSchema.map((f) => [f.key, f]));

  return (
    <div className="space-y-5">
      {/* Toolbar: Views, QR Scan & CSV Export */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#111115] p-4">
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

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/10 bg-[#09090d] px-3.5 py-2 text-xs text-[#cbd5e1]">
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
        <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-4 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="ev-heading-font text-base font-medium text-[#fafafa]">
              Being Evaluated ({queue.length})
            </h2>
          </div>

          <div className="max-h-[640px] space-y-2 overflow-y-auto pr-1">
            {loading && queue.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#94a3b8]">
                Loading queue...
              </p>
            ) : queue.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#94a3b8]">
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
                        : "border-white/[0.07] bg-[#09090d] hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-[#fafafa]">{item.fullName}</p>
                        <p className="ev-mono text-xs text-[#94a3b8]">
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
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{feedback.text}</span>
            </div>
          ) : null}

          {!reg ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-12 text-center text-[#94a3b8]">
              Select a student from the queue or scan their QR pass to open the Proctor Terminal.
            </div>
          ) : (
            <>
              {/* Student Dossier Summary */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="ev-heading-font text-2xl font-semibold text-[#fafafa]">
                      {reg.fullName}
                    </h3>
                    <p className="ev-mono mt-1 text-xs text-[#94a3b8]">
                      {reg.rollNo} · {reg.shortCode} · {reg.yearOfStudy} ·{" "}
                      <span className="text-[#f87171]">{reg.domain}</span>
                    </p>
                  </div>
                  <StatusPill status={reg.status} />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {Object.entries(reg.extraFields || {}).map(([key, val]) => {
                    if (!val) return null;
                    const def = labelMap.get(key);
                    const isUrl = typeof val === "string" && val.startsWith("https://");
                    return (
                      <div
                        key={key}
                        className="rounded-xl border border-white/[0.06] bg-[#09090d] p-3 text-xs"
                      >
                        <p className="font-medium text-[#94a3b8]">{def?.label || key}</p>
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
                          <p className="mt-1 whitespace-pre-wrap text-[#fafafa]">{val}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Proctor Evaluation Form */}
              <form
                onSubmit={handleSubmitEvaluation}
                className="space-y-5 rounded-2xl border border-white/[0.08] bg-[#111115] p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
                  <div className="flex-1 min-w-[200px]">
                    <label htmlFor="proctor-by-name" className="mb-1 block text-xs font-medium text-[#94a3b8]">
                      Proctored by *
                    </label>
                    <input
                      id="proctor-by-name"
                      type="text"
                      required
                      minLength={2}
                      value={proctorName}
                      onChange={(e) => setProctorName(e.target.value)}
                      className="ev-field-input"
                    />
                  </div>

                  {/* Live Marks Total */}
                  <div className="rounded-2xl border border-red-500/35 bg-red-600/15 px-5 py-3 text-right">
                    <p className="ev-mono text-[11px] text-[#f87171] uppercase">
                      Live Marks Total
                    </p>
                    <p className="ev-heading-font text-2xl font-semibold text-[#fafafa]">
                      {liveTotal} <span className="text-base text-[#94a3b8]">/ {liveMax}</span>
                    </p>
                  </div>
                </div>

                {/* Local Criteria Templates Bar */}
                <div className="space-y-2 rounded-xl border border-white/[0.07] bg-[#09090d] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#cbd5e1]">
                      Local Criteria Templates (saved on this device)
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={templateName}
                        onChange={(e) => setTemplateName(e.target.value)}
                        placeholder="Template name (e.g. Tech Rubric)"
                        className="ev-field-input w-48 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleSaveTemplate}
                        className="ev-btn-glass inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5 text-[#f87171]" aria-hidden="true" />
                        <span>Save</span>
                      </button>
                    </div>
                  </div>
                  {templates.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {templates.map((tpl) => (
                        <span
                          key={tpl.name}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#18181c] px-3 py-1 text-xs text-[#cbd5e1]"
                        >
                          <button
                            type="button"
                            onClick={() => handleApplyTemplate(tpl)}
                            className="cursor-pointer hover:text-white"
                          >
                            {tpl.name}
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete template ${tpl.name}`}
                            onClick={() => handleDeleteTemplate(tpl.name)}
                            className="cursor-pointer text-[#71717a] hover:text-[#f87171]"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* Criteria Rows Table */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#94a3b8]">
                      Evaluation Criteria
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCriteria((prev) => [
                          ...prev,
                          { name: "", marks: 0, maxMarks: 10, comment: "" },
                        ])
                      }
                      className="ev-btn-glass inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add criterion</span>
                    </button>
                  </div>

                  {criteria.map((row, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-2.5 rounded-xl border border-white/[0.07] bg-[#09090d] p-3 sm:grid-cols-12"
                    >
                      <input
                        type="text"
                        required
                        placeholder="Criterion name"
                        value={row.name}
                        onChange={(e) => updateCriterion(idx, "name", e.target.value)}
                        className="ev-field-input text-sm sm:col-span-4"
                      />
                      <div className="flex items-center gap-1.5 sm:col-span-3">
                        <input
                          type="number"
                          min={0}
                          max={row.maxMarks}
                          required
                          aria-label="Marks given"
                          value={row.marks}
                          onChange={(e) =>
                            updateCriterion(idx, "marks", Number(e.target.value))
                          }
                          className="ev-field-input text-center text-sm"
                        />
                        <span className="text-xs text-[#71717a]">/</span>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          required
                          aria-label="Maximum marks"
                          value={row.maxMarks}
                          onChange={(e) =>
                            updateCriterion(idx, "maxMarks", Number(e.target.value))
                          }
                          className="ev-field-input text-center text-sm"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Comment (optional)"
                        value={row.comment}
                        onChange={(e) => updateCriterion(idx, "comment", e.target.value)}
                        className="ev-field-input text-sm sm:col-span-4"
                      />
                      <div className="flex items-center justify-end sm:col-span-1">
                        {criteria.length > 1 ? (
                          <button
                            type="button"
                            aria-label="Remove criterion"
                            onClick={() =>
                              setCriteria((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/10 text-[#94a3b8] hover:text-[#f87171]"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Overall Comment */}
                <div>
                  <label htmlFor="proctor-overall-comment" className="mb-1 block text-xs font-medium text-[#94a3b8]">
                    Overall Comment
                  </label>
                  <textarea
                    id="proctor-overall-comment"
                    rows={3}
                    value={overallComment}
                    onChange={(e) => setOverallComment(e.target.value)}
                    placeholder="Key strengths, red flags, or recommendation for Leads..."
                    className="ev-field-input resize-y"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="ev-btn-primary cursor-pointer rounded-full px-6 py-2.5 text-sm disabled:opacity-60"
                  >
                    {submitting ? "Submitting..." : "Submit Report to Leads"}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => void handleQrDetected(code)}
      />
    </div>
  );
}
