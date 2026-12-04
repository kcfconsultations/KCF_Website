import React from "react";
import { ArrowRight } from "lucide-react";
import { CREW_ROLES } from "../data/recruitment.data.js";
import { useEventReveal } from "../hooks/useEventReveal.js";
import DomainIconSvg from "./DomainIconSvg.jsx";
import TitleUnderline from "../../public-website/components/TitleUnderline.jsx";

export default function CrewRolesSection({
  selectedRoleId,
  onSelectRole,
  onApplyForRole,
}) {
  const activeRole =
    CREW_ROLES.find((role) => role.id === selectedRoleId) || CREW_ROLES[0];
  const [sectionRef, isRevealed] = useEventReveal({ threshold: 0.08 });

  return (
    <section
      ref={sectionRef}
      id="crew"
      aria-labelledby="event-crew-heading"
      data-component="event-crew-roles"
      className="relative scroll-mt-20 py-16 sm:py-22"
    >
      {/* Subtle Ambient Crimson Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[360px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ED2338]/[0.06] blur-[140px]"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div
          className={`ev-pop-reveal mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end ${
            isRevealed ? "is-revealed" : ""
          }`}
        >
          <div>
            <h2
              id="event-crew-heading"
              className="text-3xl leading-[1.08] font-bold tracking-tight sm:text-5xl"
            >
              <span className="text-[#F0EDE5]">Different skills. </span>
              <span className="text-[#777777]">One crew.</span>
            </h2>
            <TitleUnderline className="mt-4" />
          </div>

          <p className="max-w-xs text-[15px] leading-relaxed text-[#777777] md:text-right">
            Pick the room where you do your sharpest work.
          </p>
        </div>

        {/* 12-Column Split Interactive Dossier Rail */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch lg:gap-8">
          {/* Left Column: Ruled domain index (one list, hairline dividers, no card stack) */}
          <div
            role="group"
            aria-label="Choose a recruitment domain"
            data-part="role-selector"
            className="flex flex-col divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.09] bg-[#141414]/70 lg:col-span-5"
          >
            {CREW_ROLES.map((role, index) => {
              const isSelected = role.id === activeRole.id;
              const staggerClass = `ev-stagger-${index + 1}`;
              const displayIndex = String(role.number).padStart(2, "0");

              return (
                <button
                  key={role.id}
                  type="button"
                  aria-label={`${role.name}: ${role.alias}`}
                  aria-pressed={isSelected}
                  data-role-id={role.id}
                  onClick={() => onSelectRole(role.id)}
                  className={`ev-domain-row ev-pop-reveal ${staggerClass} ${
                    isRevealed ? "is-revealed" : ""
                  } group grid w-full flex-1 cursor-pointer grid-cols-[1.5rem_1.25rem_minmax(0,1fr)_1rem] items-center gap-4 px-5 py-3.5 text-left`}
                >
                  <span
                    className={`ev-mono text-xs tabular-nums transition-colors ${
                      isSelected ? "text-[#ED2338]" : "text-[#777777]"
                    }`}
                  >
                    {displayIndex}
                  </span>

                  <DomainIconSvg
                    domainId={role.id}
                    className={`h-5 w-5 transition-colors ${
                      isSelected
                        ? "text-[#F0EDE5]"
                        : "text-[#777777] group-hover:text-[#F0EDE5]/80"
                    }`}
                  />

                  <span className="min-w-0">
                    <span
                      className={`ev-heading-font block truncate text-[17px] tracking-tight transition-colors ${
                        isSelected
                          ? "text-[#F0EDE5]"
                          : "text-[#F0EDE5]/70 group-hover:text-[#F0EDE5]"
                      }`}
                    >
                      {role.name}
                    </span>
                    <span className="block truncate text-xs text-[#777777]">
                      {role.alias}
                    </span>
                  </span>

                  <ArrowRight
                    className={`h-4 w-4 transition-[opacity,translate,color] duration-200 ${
                      isSelected
                        ? "translate-x-0 text-[#ED2338] opacity-100"
                        : "-translate-x-1 text-[#777777] opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          {/* Right Column: Focused Domain Dossier Panel */}
          <div className="lg:col-span-7">
            <div
              data-part="role-dossier"
              data-active-role={activeRole.id}
              className={`ev-pop-reveal ev-stagger-3 ${
                isRevealed ? "is-revealed" : ""
              } relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.09] bg-[#242424] p-7 sm:p-10`}
            >
              <div key={activeRole.id} className="ev-dossier-pop space-y-6">
                <div className="flex items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
                  <span className="ev-mono text-xs tracking-[0.18em] text-[#777777] uppercase">
                    Domain{" "}
                    <span className="text-[#ED2338]">
                      {String(activeRole.number).padStart(2, "0")}
                    </span>{" "}
                    / {String(CREW_ROLES.length).padStart(2, "0")}
                  </span>
                  <DomainIconSvg
                    domainId={activeRole.id}
                    className="h-7 w-7 text-[#ED2338]"
                    strokeWidth={1.25}
                  />
                </div>

                <div>
                  <h3 className="ev-heading-font text-3xl tracking-tight text-[#F0EDE5] sm:text-4xl">
                    {activeRole.name}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-[#777777]">
                    {activeRole.alias}
                  </p>
                </div>


                <p className="max-w-xl text-base leading-relaxed text-[#F0EDE5]/90 sm:text-[17px]">
                  {activeRole.summary}
                </p>

                <div className="flex flex-wrap gap-2">
                  {activeRole.skills.map((skill) => (
                    <span
                      key={skill}
                      className="ev-mono rounded-md border border-white/[0.09] bg-[#0D0D0D]/60 px-3.5 py-1.5 text-xs font-medium text-[#F0EDE5]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-8 flex items-center border-t border-white/[0.07] pt-6">
                <button
                  type="button"
                  onClick={() => onApplyForRole(activeRole.id)}
                  data-part="apply-for-role-cta"
                  className="ev-btn-primary inline-flex w-full cursor-pointer items-center justify-center gap-3 rounded-md px-8 py-3.5 text-base font-semibold sm:w-auto"
                >
                  <span>Apply for {activeRole.name}</span>
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
