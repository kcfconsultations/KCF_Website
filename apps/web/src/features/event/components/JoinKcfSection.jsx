import React from "react";
import { ArrowRight, QrCode } from "lucide-react";
import { useEventReveal } from "../hooks/useEventReveal.js";
import TitleUnderline from "../../public-website/components/TitleUnderline.jsx";

export default function JoinKcfSection({
  onOpenApply,
  hasRegistered = false,
}) {
  const [sectionRef, isRevealed] = useEventReveal({ threshold: 0.1 });

  return (
    <section
      ref={sectionRef}
      id="join"
      aria-labelledby="event-join-heading"
      data-component="event-join-cta"
      className="scroll-mt-20 pb-20 sm:pb-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className={`ev-pop-reveal relative overflow-hidden rounded-[2rem] border border-white/[0.09] bg-[#242424] p-8 sm:p-12 lg:p-16 ${
            isRevealed ? "is-revealed" : ""
          }`}
        >
          {/* Subtle top crimson accent edge & quiet architectural grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#ED2338]/85 to-transparent"
          />
          <div
            aria-hidden="true"
            className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-20"
          />

          <div className="relative z-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-center lg:gap-12">
            <div className="max-w-2xl">
              <h2
                id="event-join-heading"
                className="text-4xl leading-[1.04] font-bold tracking-tight text-[#F0EDE5] sm:text-5xl lg:text-6xl"
              >
                Join the <span className="text-[#ED2338]">KCF</span> team.
              </h2>

              <TitleUnderline className="mt-4" />

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#F0EDE5]/85 sm:text-lg">
                Your seat at the table is open. Pick the domain that pulls your
                curiosity, submit your application in two minutes, and walk in
                ready to build something real.
              </p>
            </div>

            <div className="flex shrink-0 items-center">
              <button
                type="button"
                onClick={() => onOpenApply()}
                data-part="join-section-cta"
                className="ev-btn-primary inline-flex w-full cursor-pointer items-center justify-center gap-3 rounded-full px-9 py-4 text-base font-semibold sm:w-auto"
              >
                {hasRegistered ? (
                  <>
                    <QrCode className="h-5 w-5" aria-hidden="true" />
                    <span>Your QR</span>
                  </>
                ) : (
                  <>
                    <span>Join the KCF team</span>
                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
