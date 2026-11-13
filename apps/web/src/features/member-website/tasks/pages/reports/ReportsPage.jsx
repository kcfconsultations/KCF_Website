import React, { useCallback, useEffect, useId, useState } from "react";
import { Download, PlusCircle } from "lucide-react";
import { api } from "../../../../../shared/api/client.js";
import Button from "../../../components/Button.jsx";
import LoadingState from "../../../components/LoadingState.jsx";
import LoadFailureState from "../../../components/LoadFailureState.jsx";
import { downloadCsv } from "../../../lib/csv.js";
import { formatIstMonthLabel } from "../../utils/formatters.js";
import MemberDrilldownModal from "./MemberDrilldownModal.jsx";
import MemberReliabilityTable from "./MemberReliabilityTable.jsx";
import PointAdjustmentModal from "./PointAdjustmentModal.jsx";
import ReportAlertsSection from "./ReportAlertsSection.jsx";
import ReportKpiGrid from "./ReportKpiGrid.jsx";

export default function ReportsPage({ workspace }) {
  const { clearLoadError, notifyError, reportLoadError } = workspace;
  const monthInputId = useId();
  const quickJumpId = useId();

  const [selectedMonth, setSelectedMonth] = useState(
    () => workspace.meData?.currentMonth || "",
  );
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const [drillMember, setDrillMember] = useState(null);
  const [drillLoading, setDrillLoading] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState(null);

  const loadReport = useCallback(
    async (monthParam) => {
      setLoading(true);
      clearLoadError();
      try {
        const suffix = monthParam
          ? `?month=${encodeURIComponent(monthParam)}`
          : "";
        const data = await api(`/tasks/reports/monthly${suffix}`);
        setReport(data);
        if (!monthParam && data.month) {
          setSelectedMonth(data.month);
        }
      } catch (e) {
        reportLoadError(e, "The monthly report could not be loaded");
      } finally {
        setLoading(false);
      }
    },
    [clearLoadError, reportLoadError],
  );

  useEffect(() => {
    void Promise.resolve().then(() => loadReport(selectedMonth));
  }, [loadReport, selectedMonth]);

  async function handleExportCsv() {
    const activeMonth = report?.month || selectedMonth;
    await workspace.run(
      async () => {
        const csvText = await api(
          `/tasks/reports/monthly/export${activeMonth ? `?month=${encodeURIComponent(activeMonth)}` : ""}`,
        );
        downloadCsv(csvText, `kcf-performance-${activeMonth || "report"}.csv`);
      },
      `Exported CSV report for ${formatIstMonthLabel(activeMonth)}`,
      false,
    );
  }

  async function openMemberDrilldown(userId) {
    const activeMonth = report?.month || selectedMonth;
    setDrillLoading(true);
    setDrillMember({
      member: { id: userId, name: "Loading…" },
      month: activeMonth,
      assignments: [],
      ledger: [],
    });
    try {
      setDrillMember(
        await api(
          `/tasks/reports/members/${encodeURIComponent(userId)}?month=${encodeURIComponent(activeMonth)}`,
        ),
      );
    } catch (e) {
      notifyError(e.message, "Member report could not be loaded");
      setDrillMember(null);
    } finally {
      setDrillLoading(false);
    }
  }

  function openAdjustmentModal(defaultUserId = "") {
    const activeMonth = report?.month || selectedMonth;
    const firstMemberId = report?.members?.[0]?.userId || "";
    setAdjustTarget({
      userId: defaultUserId || firstMemberId,
      month: activeMonth,
      nonce: Date.now(),
    });
  }

  return (
    <div className="tasks-reports">
      <div className="tasks-report-controls">
        <label htmlFor={monthInputId}>
          Report month (IST)
          <input
            id={monthInputId}
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          />
        </label>

        {report?.availableMonths?.length > 0 && (
          <label htmlFor={quickJumpId}>
            Quick jump
            <select
              id={quickJumpId}
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            >
              {report.availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatIstMonthLabel(m)} ({m})
                </option>
              ))}
            </select>
          </label>
        )}

        <div style={{ marginLeft: "auto" }} className="tasks-badge-row">
          <Button variant="secondary" onClick={() => openAdjustmentModal()}>
            <PlusCircle size={15} aria-hidden="true" />
            Adjust member points
          </Button>

          <Button
            variant="primary"
            disabled={workspace.busy || loading}
            onClick={() => void handleExportCsv()}
          >
            <Download size={15} aria-hidden="true" />
            Export monthly CSV
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingState>Compiling monthly performance metrics…</LoadingState>
      ) : !report && workspace.loadError ? (
        <LoadFailureState
          title="The monthly performance report is unavailable"
          onRetry={() => void loadReport(selectedMonth)}
        />
      ) : !report ? (
        <LoadingState>Compiling monthly performance metrics…</LoadingState>
      ) : (
        <>
          <ReportKpiGrid report={report} />

          <ReportAlertsSection
            alerts={report.alerts}
            onInspectMember={(userId) => void openMemberDrilldown(userId)}
          />

          <MemberReliabilityTable
            month={report.month}
            members={report.members}
            onInspectMember={(userId) => void openMemberDrilldown(userId)}
            onAdjustMember={openAdjustmentModal}
          />
        </>
      )}

      <MemberDrilldownModal
        drillMember={drillMember}
        loading={drillLoading}
        onClose={() => setDrillMember(null)}
      />

      <PointAdjustmentModal
        adjustTarget={adjustTarget}
        members={report?.members || []}
        workspace={workspace}
        onSaved={() => loadReport(selectedMonth)}
        onClose={() => setAdjustTarget(null)}
      />
    </div>
  );
}
