import React from "react";
import { MASTERPLAN_STEPS } from "../data/recruitment.data.js";
import { useEventReveal } from "../hooks/useEventReveal.js";
import TitleUnderline from "../../public-website/components/TitleUnderline.jsx";

export default function MasterplanSection() {
  const [sectionRef, isRevealed] = useEventReveal({ threshold: 0.1 });

  return (
    <section
      ref={sectionRef}
      id="plan"
      aria-labelledby="event-masterplan-heading"
      data-component="event-masterplan"
      className="scroll-mt-20 pb-20 pt-8 sm:pb-28 sm:pt-10"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Rounded Obsidian Showcase Container matching KCF CallToAction */}
        <div
          className={`ev-pop-reveal relative overflow-hidden rounded-[2rem] border border-white/[0.08] bg-[#242424] p-7 sm:p-11 lg:p-14 ${
            isRevealed ? "is-revealed" : ""
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 h-[320px] w-[420px] rounded-full bg-[#ED2338]/10 blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-20"
          />

          <div className="relative z-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-10">
            <div className="lg:col-span-4">
              <h2
                id="event-masterplan-heading"
                className="text-3xl leading-[1.08] font-bold tracking-tight text-[#F0EDE5] sm:text-5xl"
              >
                The process of
                <br />
                recruitment.
              </h2>

              <TitleUnderline className="mt-4" />
            </div>

            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-8">
              {MASTERPLAN_STEPS.map((step, index) => (
                <li
                  key={step.number}
                  className={`ev-pop-reveal ev-stagger-${index + 1} ${
                    isRevealed ? "is-revealed" : ""
                  } rounded-2xl border border-white/[0.08] bg-[#0D0D0D]/80 p-6 shadow-[inset_0_1px_0_rgba(240,237,229,0.04)]`}
                >
                  <span className="ev-mono inline-flex items-center justify-center rounded-full border border-[#ED2338]/35 bg-[#ED2338]/15 px-3 py-0.5 text-xs font-medium text-[#ED2338]">
                    {step.number}
                  </span>

                  <h3 className="ev-heading-font mt-5 text-2xl font-semibold tracking-tight text-[#ED2338]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-[#F0EDE5]/85">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
