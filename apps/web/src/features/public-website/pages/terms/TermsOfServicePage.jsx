import React from "react";
import TitleUnderline from "../../components/TitleUnderline.jsx";
import {
  TERMS_INTRO,
  TERMS_SECTIONS,
  TERMS_UPDATED,
} from "./terms-content.js";

export default function TermsOfServicePage() {
  return (
    <div
      data-page="terms"
      className="min-h-screen bg-[#070709] text-zinc-100 relative isolate overflow-x-clip px-4 sm:px-6 lg:px-8 pb-24 pt-[4.5rem]"
    >
      <article className="mx-auto max-w-3xl">
        <header className="border-b border-zinc-800 pb-8">
          <h1 className="font-heading font-semibold text-4xl sm:text-5xl tracking-tight text-white leading-[1.08]">
            Terms of <span className="text-public-accent">Service</span>
          </h1>
          <TitleUnderline />
          <p className="mt-4 text-xs public-label uppercase tracking-[0.14em] text-zinc-400">
            Last updated: {TERMS_UPDATED}
          </p>
          <p className="mt-5 text-zinc-300 font-sans text-base leading-relaxed">
            {TERMS_INTRO}
          </p>
        </header>

        <nav
          aria-label="Terms of service sections"
          className="border-b border-zinc-800/80 py-6"
        >
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-sm text-zinc-400">
            {TERMS_SECTIONS.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="hover:text-white transition-colors"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="divide-y divide-zinc-800/80">
          {TERMS_SECTIONS.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-heading`}
              className="scroll-mt-24 py-8 space-y-4"
            >
              <h2
                id={`${section.id}-heading`}
                className="font-heading font-semibold text-xl sm:text-2xl text-white tracking-tight"
              >
                {section.title}
              </h2>

              {section.paragraphs?.map((paragraph, index) => (
                <p
                  key={index}
                  className="text-zinc-300 font-sans text-base leading-relaxed"
                >
                  {paragraph}
                </p>
              ))}

              {section.bullets && (
                <ul className="list-disc pl-5 space-y-2.5 text-zinc-300 font-sans text-base leading-relaxed marker:text-zinc-500">
                  {section.bullets.map((bullet) => (
                    <li key={bullet.label}>
                      <strong className="font-semibold text-zinc-100">
                        {bullet.label}:
                      </strong>{" "}
                      {bullet.text}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}
