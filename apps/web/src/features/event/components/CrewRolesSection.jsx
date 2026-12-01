import React from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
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
          {/* Left Column: Compact 7-Domain Selector Rail */}
          <div
            role="group"
            aria-label="Choose a recruitment domain"
            data-part="role-selector"
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1"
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
                  className={`ev-role-card ev-pop-reveal ${staggerClass} ${
                    isRevealed ? "is-revealed" : ""
                  } group relative flex w-full cursor-pointer items-center justify-between gap-4 overflow-hidden rounded-xl px-4 py-3.5 text-left`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-y-2.5 left-0 w-[3px] rounded-r-full transition-opacity duration-200 ${
                      isSelected ? "bg-[#ED2338] opacity-100" : "opacity-0"
                    }`}
                  />

                  <span className="flex min-w-0 items-center gap-3.5 pl-1">
                    <span
                      className={`ev-mono w-5 shrink-0 text-xs transition-colors ${
                        isSelected
                          ? "font-semibold text-[#ED2338]"
                          : "text-[#777777] group-hover:text-[#F0EDE5]"
                      }`}
                    >
                      {displayIndex}
                    </span>

                    <span
                      aria-hidden="true"
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors duration-200 ${
                        isSelected
                          ? "border-[#ED2338]/45 bg-[#ED2338]/20 text-[#ED2338]"
                          : "border-white/[0.08] bg-white/[0.03] text-[#F0EDE5] group-hover:border-[#ED2338]/35 group-hover:text-[#ED2338]"
                      }`}
                    >
                      <DomainIconSvg domainId={role.id} className="h-5 w-5" />
                    </span>

                    <span className="min-w-0">
                      <span className="ev-heading-font block truncate text-lg font-semibold tracking-tight text-[#F0EDE5]">
                        {role.name}
                      </span>
                      <span className="block truncate text-xs text-[#777777]">
                        {role.alias}
                      </span>
                    </span>
                  </span>

                  {isSelected ? (
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-[#ED2338]"
                      aria-hidden="true"
                    />
                  ) : (
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-[#777777] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#F0EDE5]"
                      aria-hidden="true"
                    />
                  )}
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
              } relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.09] bg-[#242424] p-7 backdrop-blur-md sm:p-10`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#ED2338]/80 to-transparent"
              />

              <div key={activeRole.id} className="ev-dossier-pop space-y-6">
                <div className="flex items-center gap-4">
                  <span
                    aria-hidden="true"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#ED2338]/35 bg-[#ED2338]/15 text-[#ED2338]"
                  >
                    <DomainIconSvg domainId={activeRole.id} className="h-6 w-6" />
                  </span>
                  <div>
                    <h3 className="ev-heading-font text-2xl font-semibold tracking-tight text-[#F0EDE5] sm:text-3xl">
                      {activeRole.name}
                    </h3>
                    <p className="text-sm font-medium text-[#777777]">
                      {activeRole.alias}
                    </p>
                  </div>
                </div>

                <TitleUnderline />

                <p className="max-w-xl text-base leading-relaxed text-[#F0EDE5]/90 sm:text-[17px]">
                  {activeRole.summary}
                </p>

                <div className="flex flex-wrap gap-2">
                  {activeRole.skills.map((skill) => (
                    <span
                      key={skill}
                      className="ev-mono rounded-full border border-white/[0.09] bg-[#0D0D0D]/60 px-3.5 py-1.5 text-xs font-medium text-[#F0EDE5]"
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
                  className="ev-btn-primary inline-flex w-full cursor-pointer items-center justify-center gap-3 rounded-full px-8 py-3.5 text-base font-semibold sm:w-auto"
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
