import { useContent } from '../../content/ContentProvider.jsx';
import React from 'react';
import { ArrowRight } from 'lucide-react';
import TitleUnderline from '../../components/TitleUnderline.jsx';
import { useScrollReveal } from '../../hooks/useScrollReveal.js';

function renderAccentWord(text) {
  const parts = String(text).split(/(\bcuriosity\b)/i);
  if (parts.length === 1) return text;
  return parts.map((part, idx) =>
    /^curiosity$/i.test(part) ? (
      <span key={idx} className="text-public-accent">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

export default function CallToAction({ onOpenContact }) {
  const content = useContent('home');
  const titleLines = (content.ctaTitle || '').split('\n');
  const [cardRef, cardInView] = useScrollReveal({ threshold: 0.1 });

  return (
    <section
      data-component="contact-call-to-action"
      aria-labelledby="contact-cta-title"
      className="relative py-16 sm:py-24 bg-[#070709] border-t border-zinc-800/80 overflow-hidden"
    >
      {/* Background subtle radial glow */}
      <div className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-red-600/10 rounded-full blur-[140px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          ref={cardRef}
          className={`relative rounded-3xl bg-[#0b0b0f] border border-zinc-800/90 p-8 sm:p-12 lg:p-16 overflow-hidden scroll-reveal-scale ${
            cardInView ? 'is-revealed' : ''
          }`}
        >
          {/* Subtle grid pattern inside */}
          <div className="absolute inset-0 bg-grid-pattern opacity-20 pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8 lg:gap-12">
            {/* Left Content */}
            <div className="max-w-3xl space-y-4">
              {/* Headline */}
              <h2
                id="contact-cta-title"
                className="section-title text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.15]"
              >
                {titleLines.length > 1 ? (
                  <>
                    <span className="block text-white">{renderAccentWord(titleLines[0])}</span>
                    <span className="block section-title-accent mt-1">
                      {titleLines.slice(1).join(' ')}
                    </span>
                  </>
                ) : (
                  <span className="whitespace-pre-line text-white">
                    {renderAccentWord(content.ctaTitle)}
                  </span>
                )}
              </h2>
              <TitleUnderline />

              <p className="text-sm sm:text-base text-zinc-400 max-w-xl font-normal leading-relaxed pt-1">
                {content.ctaDescription}
              </p>
            </div>

            {/* Right Action Button */}
            <div className="shrink-0 flex items-center">
              <button
                type="button"
                onClick={onOpenContact}
                className="group relative inline-flex items-center gap-3 px-8 py-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-base transition-all duration-200 shadow-xl shadow-red-600/30 hover:shadow-red-600/50 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <span>{content.ctaLabel}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
