import React, { useEffect, useId, useRef } from "react";
import { Award, CheckCircle2, Images, Layers, X } from "lucide-react";

/**
 * Native top-layer <dialog> for reviewing an archived event's full dossier
 * and switching through its documentary gallery frames.
 */
export default function EventDossierDialog({
  event,
  selectedFrameIndex = 0,
  onSelectFrame,
  onClose,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const isOpen = Boolean(event);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", handleClose);

    // Fallback light-dismiss for browsers without native <dialog closedby="any"> support (e.g., Safari).
    const supportsClosedBy =
      typeof HTMLDialogElement !== "undefined" &&
      "closedBy" in HTMLDialogElement.prototype;

    if (supportsClosedBy) {
      return () => {
        dialog.removeEventListener("close", handleClose);
      };
    }

    const isOutside = (pointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        pointerEvent.clientX < rect.left ||
        pointerEvent.clientX > rect.right ||
        pointerEvent.clientY < rect.top ||
        pointerEvent.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const handlePointerDown = (pointerEvent) => {
      pressedOutside = isOutside(pointerEvent);
    };
    const handlePointerUp = (pointerEvent) => {
      if (pressedOutside && isOutside(pointerEvent)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);

    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, [onClose]);

  const gallery = event?.gallery || [];
  const activeFrame =
    gallery[selectedFrameIndex] || event?.heroImage || gallery[0] || null;

  return (
    <dialog
      ref={dialogRef}
      {...{ closedby: "any" }}
      aria-labelledby={isOpen ? titleId : undefined}
      aria-label={isOpen ? undefined : "Event dossier"}
      className="ev-dossier-dialog"
    >
      {event && (
        <>
          {/* Sticky Dialog Header */}
          <div className="flex items-start justify-between gap-4 border-b border-white/10 bg-[#111015] px-5 py-4 sm:px-7 sm:py-5 shrink-0">
            <div className="min-w-0">
              <span className="ev-micro text-zinc-400 block mb-1">
                {event.categoryLabel}
              </span>
              <h1
                id={titleId}
                className="font-heading text-xl sm:text-2xl font-semibold text-white tracking-tight"
              >
                {event.title}: {event.subtitle}
              </h1>
            </div>

            <form method="dialog" className="shrink-0">
              <button
                type="submit"
                autoFocus
                aria-label="Close event dossier"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#1d1c22] text-zinc-300 hover:border-red-500/40 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>

          {/* Scrollable Dossier Body */}
          <div className="overflow-y-auto px-5 py-5 sm:px-7 sm:py-6 space-y-6">
            {/* Hero / Selected Gallery Frame + 5-photo Vault switcher */}
            {activeFrame && (
              <section aria-label="Event media vault" className="space-y-3">
                <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#0c0c10] aspect-[16/9]">
                  <img
                    src={activeFrame.src}
                    alt={activeFrame.alt}
                    width={activeFrame.width || 1200}
                    height={activeFrame.height || 900}
                    fetchPriority="low"
                    className="h-full w-full object-cover"
                  />
                </div>

                {gallery.length > 0 && (
                  <div
                    role="group"
                    aria-label="Select gallery frame"
                    className="grid grid-cols-2 sm:grid-cols-5 gap-2.5"
                  >
                    {gallery.map((frame, index) => {
                      const isActive = index === selectedFrameIndex;
                      return (
                        <button
                          key={frame.id}
                          type="button"
                          aria-label={frame.alt}
                          aria-pressed={isActive}
                          onClick={() => onSelectFrame(index)}
                          className={`group relative overflow-hidden rounded-lg border text-left transition-all cursor-pointer ${
                            isActive
                              ? "border-red-500 ring-1 ring-red-500/50"
                              : "border-white/10 opacity-75 hover:opacity-100 hover:border-white/25"
                          }`}
                        >
                          <img
                            src={frame.src}
                            alt={frame.alt}
                            width={frame.width || 400}
                            height={frame.height || 300}
                            fetchPriority="low"
                            className="aspect-[4/3] w-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Overview */}
            <section className="rounded-xl border border-white/10 bg-[#1a191f] p-5 space-y-2.5">
              <div className="flex items-center gap-2 ev-kicker text-red-300">
                <Layers className="h-3.5 w-3.5 text-public-accent" aria-hidden="true" />
                <span>Event Overview</span>
              </div>
              <p className="text-sm sm:text-base text-zinc-200 leading-relaxed">
                {event.dossier.overview}
              </p>
            </section>

            {/* Competition Flow (3 Stages) */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 ev-kicker text-zinc-300">
                <Images className="h-3.5 w-3.5 text-public-accent" aria-hidden="true" />
                <span>Competition Format &amp; Flow</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {event.dossier.stages.map((stage) => (
                  <div
                    key={stage.step}
                    className="rounded-xl border border-white/10 bg-[#18171c] p-4 space-y-2"
                  >
                    <span className="ev-micro text-public-accent block">
                      STAGE // {stage.step}
                    </span>
                    <h2 className="font-heading text-base font-semibold text-white">
                      {stage.title}
                    </h2>
                    <p className="text-sm text-zinc-300 leading-relaxed">
                      {stage.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Judging Criteria */}
            <section className="rounded-xl border border-white/10 bg-[#18171c] p-5 space-y-3">
              <div className="flex items-center gap-2 ev-kicker text-zinc-300">
                <Award className="h-3.5 w-3.5 text-public-accent" aria-hidden="true" />
                <span>Judging Evaluation Pillars</span>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {event.dossier.evaluationCriteria.map((criterion) => (
                  <li
                    key={criterion}
                    className="flex items-center gap-2.5 rounded-lg bg-[#111015] border border-white/[0.06] px-3.5 py-2.5 text-sm text-zinc-200"
                  >
                    <CheckCircle2
                      className="h-4 w-4 text-emerald-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{criterion}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </dialog>
  );
}
