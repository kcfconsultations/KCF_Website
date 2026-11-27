import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';

const frameworks = [
  {
    id: 'profitability',
    name: 'Profitability Tree',
    category: 'Diagnostic',
    summary: 'Deconstruct complex bottom-line decline into isolated price, volume, and cost components.',
    nodes: [
      {
        title: 'Total Profit ($)',
        children: [
          {
            title: 'Revenue ($)',
            subnodes: ['Units Sold (Volume)', 'Average Realized Price ($/unit)', 'Product Mix Shift']
          },
          {
            title: 'Total Costs ($)',
            subnodes: ['Variable COGS (Raw Materials, Freight)', 'Fixed Overhead (SG&A, R&D, Facilities)', 'Customer Acquisition Cost (CAC)']
          }
        ]
      }
    ]
  },
  {
    id: 'market-entry',
    name: 'Market Entry Framework',
    category: 'Strategy & Growth',
    summary: 'Evaluate geographic expansion or new vertical entry with 4 rigorous evaluation pillars.',
    nodes: [
      {
        title: 'New Market Opportunity',
        children: [
          {
            title: '1. Market Attractiveness',
            subnodes: ['TAM, SAM, SOM Sizing', 'Historical & Projected CAGR', 'Margin Dynamics & Barriers to Entry']
          },
          {
            title: '2. Competitive Landscape',
            subnodes: ['Incumbent Market Share & Moats', 'Substitutes & Threat of New Entrants', 'Pricing Power & Value Proposition']
          },
          {
            title: '3. Company Capabilities',
            subnodes: ['Core Competency Fit', 'Supply Chain / Distribution Access', 'Capital Runway & Unit Economics']
          },
          {
            title: '4. Entry Mode & Risks',
            subnodes: ['Organic Build vs. M&A vs. JV', 'Regulatory & IP Compliance', 'Scenario Modeling & Downside Protection']
          }
        ]
      }
    ]
  },
  {
    id: 'mece',
    name: 'MECE Issue Tree',
    category: 'Foundational Rigor',
    summary: 'Mutually Exclusive, Collectively Exhaustive problem breakdown preventing blindspots.',
    nodes: [
      {
        title: 'Core Business Dilemma',
        children: [
          {
            title: 'Internal Levers',
            subnodes: ['Operational Efficiency & Yield', 'Product Innovation & UX', 'Talent & Organizational Agility']
          },
          {
            title: 'External Levers',
            subnodes: ['Macroeconomic Shifts & Inflation', 'Consumer Behavior & Demographics', 'Regulatory Mandates & Tax Policies']
          }
        ]
      }
    ]
  }
];

export default function FrameworkExplorer() {
  const [activeTab, setActiveTab] = useState('profitability');
  const currentFw = frameworks.find(f => f.id === activeTab) || frameworks[0];

  return (
    <section id="frameworks" data-component="framework-explorer" aria-labelledby="frameworks-title" className="relative py-20 lg:py-28 bg-[#070709] border-t border-zinc-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12 border-b border-zinc-800/80 pb-6">
          <div>
            <div className="text-xs sm:text-sm font-mono font-bold tracking-[0.18em] uppercase text-red-500 mb-2">
              METHODOLOGY & TOOLKIT
            </div>
            <h2 id="frameworks-title" className="text-3xl sm:text-4xl font-extrabold text-white">
              Structured Frameworks in Action
            </h2>
          </div>
          <p className="text-sm sm:text-base text-zinc-400 max-w-md">
            Interactive structural tools we teach and deploy across client advisory and elite case championships.
          </p>
        </div>

        {/* Tab Selector */}
        <div role="group" aria-label="Framework" data-part="framework-selector" className="flex flex-wrap gap-2 sm:gap-3 mb-8">
          {frameworks.map((fw) => (
            <button
              key={fw.id}
              aria-pressed={activeTab === fw.id}
              aria-controls="framework-detail"
              onClick={() => setActiveTab(fw.id)}
              className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer ${
                activeTab === fw.id
                  ? 'bg-red-600 text-white shadow-lg shadow-red-600/30'
                  : 'bg-zinc-900/80 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
              }`}
            >
              <span>{fw.name}</span>
            </button>
          ))}
        </div>

        {/* Framework Interactive Canvas Card */}
        <div id="framework-detail" data-part="framework-detail" aria-live="polite" className="rounded-2xl bg-[#0d0d12] border border-zinc-800 p-6 sm:p-10 shadow-2xl">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-6 border-b border-zinc-800/80">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-red-400 bg-red-950/60 px-2 py-0.5 rounded border border-red-800/50">
                {currentFw.category}
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-white mt-1.5">{currentFw.name}</h3>
            </div>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-lg">
              {currentFw.summary}
            </p>
          </div>

          {/* Interactive Tree Structure */}
          <div className="pt-8 overflow-x-auto">
            <div className="min-w-[640px] space-y-6">
              
              {/* Root Node */}
              <div className="flex justify-center">
                <div className="px-6 py-3 rounded-xl bg-red-600/20 border border-red-500 text-white font-bold font-mono text-sm sm:text-base shadow-lg shadow-red-600/20 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                  <span>{currentFw.nodes[0].title}</span>
                </div>
              </div>

              {/* Connecting line */}
              <div className="flex justify-center">
                <div className="w-[2px] h-6 bg-zinc-700" />
              </div>

              {/* Level 1 Children */}
              <div className={`grid gap-4 ${
                currentFw.nodes[0].children.length === 4 ? 'grid-cols-4' : 'grid-cols-2'
              }`}>
                {currentFw.nodes[0].children.map((child, idx) => (
                  <div key={idx} className="flex flex-col items-center">
                    
                    {/* Branch Node */}
                    <div className="w-full text-center px-4 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs sm:text-sm font-semibold text-zinc-200">
                      {child.title}
                    </div>

                    <div className="w-[1px] h-4 bg-zinc-800 my-1" />

                    {/* Subnode leaves */}
                    <div className="w-full space-y-2">
                      {child.subnodes.map((sub, subIdx) => (
                        <div
                          key={subIdx}
                          className="p-2.5 rounded-lg bg-zinc-950/70 border border-zinc-800/80 text-xs text-zinc-300 flex items-start gap-2 hover:border-red-500/50 hover:bg-zinc-900 transition-colors"
                        >
                          <ChevronRight className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                          <span>{sub}</span>
                        </div>
                      ))}
                    </div>

                  </div>
                ))}
              </div>

            </div>
          </div>

        </div>

      </div>
    </section>
  );
}

