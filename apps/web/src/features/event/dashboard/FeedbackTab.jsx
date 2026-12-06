import React, { useEffect, useRef, useState } from "react";
import { Star } from "lucide-react";
import { fetchEventFeedback } from "../services/recruitment-client.js";
import { DashboardRefreshButton } from "./DashboardControls.jsx";
import { showEventToast } from "./event-toast.js";

function formatDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function FeedbackTab() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ratingFilter, setRatingFilter] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);
  const reqSeqRef = useRef(0);

  useEffect(() => {
    const seq = ++reqSeqRef.current;
    let active = true;
    fetchEventFeedback()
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
          message: err?.message || "Failed to load feedback",
        });
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  function triggerRefresh() {
    setLoading(true);
    setRefreshTick((t) => t + 1);
  }

  const summary = data?.summary || {
    total: 0,
    averageRating: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  };
  const items = data?.items || [];
  const visibleItems =
    ratingFilter > 0 ? items.filter((r) => r.rating === ratingFilter) : items;

  return (
    <div data-part="event-feedback-tab" className="space-y-6">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-[#ED2338]/30 bg-gradient-to-br from-[#ED2338]/14 via-[#141418] to-[#111115] px-5 py-4 lg:col-span-4">
          <span className="ev-mono text-[11px] font-medium tracking-[0.14em] text-[#f87171] uppercase">
            Average Rating
          </span>

          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="ev-heading-font text-4xl leading-none font-bold tracking-tight tabular-nums text-[#F0EDE5]">
              {summary.total > 0 ? summary.averageRating.toFixed(1) : "0.0"}
            </span>
            <span className="text-sm text-[#94a3b8]">/ 5</span>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-white/[0.08] pt-3 text-xs text-[#94a3b8]">
            <div className="flex items-center gap-1" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`h-3.5 w-3.5 ${
                    n <= Math.round(summary.averageRating)
                      ? "fill-[#ED2338] text-[#ED2338]"
                      : "text-[#404040]"
                  }`}
                />
              ))}
            </div>
            <span className="tabular-nums">
              {summary.total} {summary.total === 1 ? "response" : "responses"}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-4 lg:col-span-8">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="ev-mono text-[11px] font-medium tracking-[0.14em] text-[#94a3b8] uppercase">
              Rating Breakdown
            </span>
            {ratingFilter > 0 ? (
              <button
                type="button"
                onClick={() => setRatingFilter(0)}
                className="cursor-pointer text-xs font-medium text-[#f87171] hover:text-white"
              >
                Clear filter
              </button>
            ) : (
              <span className="text-[11px] text-[#71717a]">
                Click a row to filter
              </span>
            )}
          </div>

          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = summary.distribution?.[star] || 0;
              const pct = summary.total > 0 ? (count / summary.total) * 100 : 0;
              const active = ratingFilter === star;
              return (
                <button
                  key={star}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setRatingFilter((prev) => (prev === star ? 0 : star))
                  }
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-1 text-left transition-colors ${
                    active ? "bg-[#ED2338]/12" : "hover:bg-white/[0.03]"
                  }`}
                >
                  <span className="ev-mono flex w-10 shrink-0 items-center gap-1 text-xs text-[#F0EDE5]">
                    {star}
                    <Star
                      className="h-3 w-3 fill-[#ED2338] text-[#ED2338]"
                      aria-hidden="true"
                    />
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="h-full rounded-full bg-[#ED2338] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="ev-mono w-8 shrink-0 text-right text-xs tabular-nums text-[#94a3b8]">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Responses List */}
      <div className="rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="ev-heading-font text-lg font-semibold text-[var(--ev-dash-ink)]">
            Website Feedback ({visibleItems.length})
          </h2>
          <DashboardRefreshButton onClick={triggerRefresh} />
        </div>

        {loading && items.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--ev-dash-muted)]">
            Loading
          </p>
        ) : visibleItems.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/[0.08] bg-[var(--ev-dash-well)] py-10 text-center text-sm text-[var(--ev-dash-muted)]">
            {ratingFilter > 0
              ? `No ${ratingFilter}-star responses yet.`
              : "No feedback submitted yet."}
          </p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {visibleItems.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-2 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`${entry.rating} out of 5 stars`}
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`h-3.5 w-3.5 ${
                            n <= entry.rating
                              ? "fill-[#ED2338] text-[#ED2338]"
                              : "text-[#404040]"
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <span className="text-sm font-medium text-[var(--ev-dash-ink)]">
                      {entry.fullName}
                    </span>
                    <span className="ev-mono text-xs text-[var(--ev-dash-muted)]">
                      {entry.email}
                    </span>
                    <span className="text-xs text-[#f87171]">
                      {entry.domain}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#cbd5e1]">
                    {entry.comment || (
                      <span className="text-xs text-[#71717a]">No comment</span>
                    )}
                  </p>
                </div>

                <span className="ev-mono shrink-0 text-[11px] text-[#71717a]">
                  {formatDate(entry.updatedAt || entry.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
