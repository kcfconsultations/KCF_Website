import React from 'react';
import { CheckCircle2 } from 'lucide-react';

const projects = [
  {
    id: 1,
    title: 'Enterprise SaaS Pricing & Market Expansion',
    client: 'Series B AI Data Platform',
    industry: 'Enterprise Software / AI',
    metric: '+38% Net Revenue Retention',
    overview: 'Restructured usage-based tier pricing, formulated sales playbooks for Fortune 500 procurement, and eliminated 22% customer drop-off.',
    tags: ['Pricing Architecture', 'GTM Strategy', 'B2B Enterprise'],
    impact: ['Shifted 40% of customer base to annual contracts', 'Expanded ACV from  to ', 'Delivered pitch to Board & Lead VC']
  },
  {
    id: 2,
    title: 'Sustainable Energy Grid & Storage Optimization',
    client: 'CleanTech Infrastructure Firm',
    industry: 'Renewables & Utilities',
    metric: '.4M Annualized Cost Savings',
    overview: 'Modeled dynamic regional electricity tariffs, designed battery storage peak-shaving strategies, and negotiated pro-forma utility agreements.',
    tags: ['Unit Economics', 'Operational Turnaround', 'CleanTech'],
    impact: ['Prevented peak surge penalty fees across 120 hubs', 'Shortened payback period from 4.2 to 2.6 years', 'Adopted as standard corporate blueprint']
  },
  {
    id: 3,
    title: 'National Digital Skilling & Career Placement Model',
    client: 'Non-Profit EdTech Alliance',
    industry: 'Social Impact & Education',
    metric: '14,000+ Students Upskilled',
    overview: 'Conducted cross-state baseline labor surveys, streamlined employer interview pathways, and structured low-cost credentialing curricula.',
    tags: ['Social Impact', 'Public Sector', 'Scaling Model'],
    impact: ['82% verified job placement within 90 days', 'Secured .2M multi-year foundation grant', 'Expanded footprint across 6 regional chapters']
  }
];

export default function CaseStudies() {

  return (
    <section id="cases" data-component="legacy-case-studies" aria-labelledby="legacy-cases-title" className="relative py-20 lg:py-28 bg-[#09090d] border-t border-zinc-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12 border-b border-zinc-800/80 pb-6">
          <div>
            <div className="text-xs sm:text-sm font-mono font-bold tracking-[0.18em] uppercase text-red-500 mb-2">
              CLIENT IMPACT & WORK
            </div>
            <h2 id="legacy-cases-title" className="text-3xl sm:text-4xl font-extrabold text-white">
              Selected Engagements
            </h2>
          </div>
          <p className="text-sm sm:text-base text-zinc-400 max-w-md">
            Tangible business outcomes delivered by KCF consulting project teams.
          </p>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {projects.map((proj) => (
            <article
              key={proj.id}
              data-component="legacy-case-card"
              aria-labelledby={`legacy-case-${proj.id}-title`}
              className="rounded-2xl bg-[#0e0e14] border border-zinc-800 p-6 sm:p-8 flex flex-col justify-between hover:border-red-500/50 hover:shadow-xl hover:shadow-red-950/20 transition-all duration-300 group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 bg-zinc-900 px-2 py-1 rounded border border-zinc-800">
                    {proj.industry}
                  </span>
                  <span className="text-xs font-mono font-bold text-red-400">
                    {proj.client}
                  </span>
                </div>

                <h3 id={`legacy-case-${proj.id}-title`} className="text-xl font-bold text-white mb-3 group-hover:text-red-400 transition-colors">
                  {proj.title}
                </h3>

                <p className="text-xs sm:text-sm text-zinc-400 mb-6 leading-relaxed">
                  {proj.overview}
                </p>

                {/* Key Metric Highlight */}
                <div className="p-4 rounded-xl bg-zinc-950/90 border border-zinc-800/90 mb-6">
                  <span className="text-[10px] uppercase font-mono text-zinc-400 block">KEY OUTCOME:</span>
                  <span className="text-lg sm:text-xl font-extrabold text-red-500 mt-0.5 block">
                    {proj.metric}
                  </span>
                </div>

                {/* Bullets */}
                <div className="space-y-2 mb-6">
                  {proj.impact.map((point, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-zinc-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tags */}
              <div className="pt-4 border-t border-zinc-800/60 flex flex-wrap gap-1.5">
                {proj.tags.map((tag, idx) => (
                  <span key={idx} className="text-[10px] font-mono text-zinc-400 bg-zinc-900/60 px-2 py-0.5 rounded">
                    #{tag}
                  </span>
                ))}
              </div>

            </article>
          ))}
        </div>

      </div>
    </section>
  );
}

