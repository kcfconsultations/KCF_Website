import React, { useState } from "react";
import { ChevronDown, Minus, Phone, Plus } from "lucide-react";
import {
  RECRUITMENT_FAQS,
  RECRUITMENT_POCS,
} from "../data/recruitment.data.js";
import { useEventReveal } from "../hooks/useEventReveal.js";
import TitleUnderline from "../../public-website/components/TitleUnderline.jsx";

export default function RecruitmentFaqSection() {
  const [openId, setOpenId] = useState(RECRUITMENT_FAQS[0].id);
  const [openPocId, setOpenPocId] = useState(null);
  const [sectionRef, isRevealed] = useEventReveal({ threshold: 0.08 });

  return (
    <section
      ref={sectionRef}
      id="faq"
      aria-labelledby="event-faq-heading"
      data-component="event-faq"
      className="scroll-mt-20 pb-24 pt-2 sm:pb-32 sm:pt-4"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left 4 Columns: Sticky Minimal Heading & Quiet Contact Card */}
          <div
            className={`ev-pop-reveal lg:col-span-4 lg:sticky lg:top-28 lg:self-start ${
              isRevealed ? "is-revealed" : ""
            }`}
          >
            <h2
              id="event-faq-heading"
              className="text-3xl leading-[1.08] font-bold tracking-tight sm:text-5xl"
            >
              <span className="text-[#F0EDE5]">Questions,</span>
              <br />
              <span className="text-[#777777]">answered.</span>
            </h2>

            <TitleUnderline className="mt-4" />

            <p className="mt-4 text-[15px] leading-relaxed text-[#777777]">
              Clear answers before you submit your application.
            </p>

            <div
              data-part="event-poc-card"
              className="mt-7 rounded-2xl border border-white/[0.08] bg-[#242424] p-5"
            >
              <span className="ev-mono block text-[11px] font-medium tracking-[0.16em] text-[#ED2338] uppercase">
                Point of Contact
              </span>
              <span className="mt-1.5 block text-sm leading-relaxed text-[#F0EDE5]/80">
                Still have questions? Reach out directly to our POCs.
              </span>

              <div className="mt-3 divide-y divide-white/[0.08]">
                {RECRUITMENT_POCS.map((poc) => {
                  const isPocOpen = openPocId === poc.id;
                  const panelId = `event-poc-panel-${poc.id}`;

                  return (
                    <div key={poc.id} data-poc-id={poc.id}>
                      <button
                        type="button"
                        aria-expanded={isPocOpen}
                        aria-controls={panelId}
                        onClick={() =>
                          setOpenPocId((current) =>
                            current === poc.id ? null : poc.id,
                          )
                        }
                        className="group flex w-full cursor-pointer items-center justify-between gap-3 py-3 text-left"
                      >
                        <span
                          className={`text-sm font-medium transition-colors ${
                            isPocOpen
                              ? "text-[#ED2338]"
                              : "text-[#F0EDE5] group-hover:text-[#ED2338]"
                          }`}
                        >
                          {poc.name}
                        </span>
                        <ChevronDown
                          aria-hidden="true"
                          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                            isPocOpen
                              ? "rotate-180 text-[#ED2338]"
                              : "text-[#777777] group-hover:text-[#F0EDE5]"
                          }`}
                        />
                      </button>

                      <div
                        id={panelId}
                        aria-hidden={!isPocOpen}
                        className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
                          isPocOpen
                            ? "grid-rows-[1fr] opacity-100"
                            : "pointer-events-none grid-rows-[0fr] opacity-0"
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div className="mb-3 space-y-1.5 rounded-xl border border-white/[0.07] bg-[#161616] px-3.5 py-2.5 text-xs">
                            <span className="block font-medium text-[#D4D4D4]">
                              {poc.role}
                            </span>
                            <a
                              href={`tel:${poc.phone}`}
                              tabIndex={isPocOpen ? 0 : -1}
                              className="ev-mono inline-flex items-center gap-1.5 text-[#F0EDE5] transition-colors hover:text-[#ED2338]"
                            >
                              <Phone
                                className="h-3.5 w-3.5 text-[#ED2338]"
                                aria-hidden="true"
                              />
                              <span>{poc.phone}</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 8 Columns: Borderless Hairline Accordion Rows */}
          <div
            className={`ev-pop-reveal ev-stagger-2 lg:col-span-8 ${
              isRevealed ? "is-revealed" : ""
            }`}
          >
            <div className="border-t border-white/[0.08]">
              {RECRUITMENT_FAQS.map((item) => {
                const isOpen = openId === item.id;
                const answerId = `event-faq-answer-${item.id}`;

                return (
                  <div
                    key={item.id}
                    data-faq-id={item.id}
                    className="border-b border-white/[0.08]"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                      onClick={() =>
                        setOpenId((current) =>
                          current === item.id ? null : item.id,
                        )
                      }
                      className="group flex w-full cursor-pointer items-start justify-between gap-4 py-6 text-left"
                    >
                      <span className="flex items-start gap-4">
                        <span
                          className={`ev-mono pt-1 text-xs font-medium transition-colors ${
                            isOpen
                              ? "text-[#ED2338]"
                              : "text-[#777777] group-hover:text-[#ED2338]"
                          }`}
                        >
                          {item.number}
                        </span>
                        <span className="ev-heading-font text-xl font-semibold tracking-tight text-[#F0EDE5] transition-colors group-hover:text-[#ED2338] sm:text-2xl">
                          {item.question}
                        </span>
                      </span>

                      <span
                        aria-hidden="true"
                        className={`shrink-0 pt-1 transition-colors ${
                          isOpen
                            ? "text-[#ED2338]"
                            : "text-[#777777] group-hover:text-[#F0EDE5]"
                        }`}
                      >
                        {isOpen ? (
                          <Minus className="h-5 w-5" />
                        ) : (
                          <Plus className="h-5 w-5" />
                        )}
                      </span>
                    </button>

                    <div id={answerId} hidden={!isOpen}>
                      <p className="pb-6 pl-9 pr-4 text-[15px] leading-relaxed text-[#F0EDE5]/85 sm:text-base">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
