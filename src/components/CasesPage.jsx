import React, { useState } from 'react';
import { Briefcase, BrainCircuit, CheckCircle2, ArrowRight, RefreshCw, Award, Sparkles, TrendingUp, Filter, ChevronRight, Layers } from 'lucide-react';
import confetti from 'canvas-confetti';
import StockTickerBanner from './StockTickerBanner';

// Interactive Simulator Scenarios
const simulatorCases = [
  {
    id: 'voltdrive',
    client: 'VoltDrive EV Charging',
    industry: 'CleanTech / Infrastructure',
    difficulty: 'Senior Consultant Level',
    problem: 'VoltDrive expanded to 350 urban stations, but station operating margin plummeted from +18% to -4% over the last two quarters despite high vehicle footfall.',
    steps: [
      {
        question: 'Step 1: How do you structure the initial root-cause diagnosis using a MECE framework?',
        options: [
          {
            text: 'Launch an aggressive digital marketing & voucher campaign immediately to boost volume.',
            correct: false,
            feedback: 'Premature recommendation without diagnosing revenue vs. cost drivers first.'
          },
          {
            text: 'Deconstruct Operating Margin into Revenue Drivers (Utilization Rate × Tariff/kWh) vs. Cost Drivers (Grid Peak Electricity Fees + Maintenance Downtime).',
            correct: true,
            feedback: 'Spot on! This isolates price, volume, variable electricity demand surcharges, and fixed hardware maintenance.'
          },
          {
            text: 'Lay off 50% of the maintenance team to quickly cut fixed operating expenses.',
            correct: false,
            feedback: 'Dangerous! Cutting maintenance increases charger downtime and exacerbates driver churn.'
          }
        ]
      },
      {
        question: 'Step 2: Analysis shows Station Utilization is steady at 65%, but electricity peak-demand surcharges surged by 42%. What is your strategic hypothesis?',
        options: [
          {
            text: 'Drivers are charging primarily during local utility peak hours (4 PM - 9 PM), triggering steep surge tariffs that VoltDrive absorbs.',
            correct: true,
            feedback: 'Exact analytical insight. Peak demand charges from local utilities are eroding unit margins.'
          },
          {
            text: 'VoltDrive should immediately shut down stations during the evening hours.',
            correct: false,
            feedback: 'Turning off chargers during peak driver demand destroys customer trust and market share.'
          },
          {
            text: 'VoltDrive should exit all 350 locations and sell hardware assets.',
            correct: false,
            feedback: 'Overreaction without testing operational or pricing levers.'
          }
        ]
      },
      {
        question: 'Step 3: What actionable, high-ROI solution do you present to the Board of Directors?',
        options: [
          {
            text: 'Deploy on-site Battery Energy Storage Systems (BESS) for peak shaving + introduce dynamic off-peak driver pricing incentives.',
            correct: true,
            feedback: 'Outstanding! BESS shaves demand spikes by 35% and dynamic pricing shifts 20% of charging to green off-peak hours, returning margins to +22%.'
          },
          {
            text: 'Double the charging price across all hours immediately.',
            correct: false,
            feedback: 'Elasticity analysis indicates a 2x price hike causes 45% driver churn to rival networks.'
          }
        ]
      }
    ]
  },
  {
    id: 'fintech',
    client: 'NeoPay Digital Banking',
    industry: 'FinTech / Payments',
    difficulty: 'Engagement Manager Level',
    problem: 'NeoPay acquired 2.4M users across Southeast Asia, but customer acquisition cost (CAC) jumped from $14 to $48 while 90-day retention fell to 19%.',
    steps: [
      {
        question: 'Step 1: Which cohort metric should you investigate first to pinpoint the leak?',
        options: [
          {
            text: 'Analyze channel-specific CAC vs. 90-day LTV and user onboarding drop-off funnels by acquisition source.',
            correct: true,
            feedback: 'Correct! Paid influencer ads brought low-intent bounty seekers who uninstalled after collecting sign-up bonuses.'
          },
          {
            text: 'Spend more budget on nationwide television advertising.',
            correct: false,
            feedback: 'This accelerates cash burn without fixing the funnel leak.'
          }
        ]
      },
      {
        question: 'Step 2: You discover that organic referral users have a 4.2x higher 6-month retention than paid ad users. What is your recommendation?',
        options: [
          {
            text: 'Reallocate 60% of paid ad spend into high-utility merchant cashback loops and peer-to-peer split bill referral rewards.',
            correct: true,
            feedback: 'Excellent strategic shift. Organic viral coefficient k-factor improves to 1.35 and CAC drops by 58%.'
          },
          {
            text: 'Eliminate all merchant partnerships and focus purely on crypto trading.',
            correct: false,
            feedback: 'Shifting to high-volatility products alienates the core digital banking user base.'
          }
        ]
      }
    ]
  }
];

// Real Client Case Studies Archive
const caseStudies = [
  {
    id: 1,
    title: 'Enterprise SaaS Pricing & Market Expansion',
    client: 'Series B AI Data Platform',
    industry: 'Enterprise Software / AI',
    metric: '+38% Net Revenue Retention',
    overview: 'Restructured usage-based tier pricing, formulated sales playbooks for Fortune 500 procurement, and eliminated 22% customer drop-off.',
    tags: ['Pricing Architecture', 'GTM Strategy', 'B2B Enterprise'],
    impact: [
      'Shifted 40% of customer base to annual committed contracts',
      'Expanded Average Contract Value (ACV) by $45,000',
      'Delivered strategic pitch deck to Board of Directors & Lead VC'
    ]
  },
  {
    id: 2,
    title: 'Sustainable Energy Grid & Storage Optimization',
    client: 'CleanTech Infrastructure Firm',
    industry: 'Renewables & Utilities',
    metric: '$1.4M Annualized Cost Savings',
    overview: 'Modeled dynamic regional electricity tariffs, designed battery storage peak-shaving strategies, and negotiated pro-forma utility agreements.',
    tags: ['Unit Economics', 'Operational Turnaround', 'CleanTech'],
    impact: [
      'Prevented peak surge penalty fees across 120 urban hubs',
      'Shortened hardware payback period from 4.2 to 2.6 years',
      'Adopted as standard corporate operating blueprint'
    ]
  },
  {
    id: 3,
    title: 'National Digital Skilling & Career Placement Model',
    client: 'Non-Profit EdTech Alliance',
    industry: 'Social Impact & Education',
    metric: '14,000+ Students Upskilled',
    overview: 'Conducted cross-state baseline labor surveys, streamlined employer interview pathways, and structured low-cost credentialing curricula.',
    tags: ['Social Impact', 'Public Sector', 'Scaling Model'],
    impact: [
      '82% verified job placement within 90 days of graduation',
      'Secured $1.2M multi-year foundation grant',
      'Expanded organizational footprint across 6 regional state chapters'
    ]
  },
  {
    id: 4,
    title: 'Omnichannel Retail Supply Chain & Inventory Turnaround',
    client: 'D2C Consumer Brands Group',
    industry: 'Retail & Consumer Goods',
    metric: '-26% Working Capital Tied Up',
    overview: 'Engineered automated safety stock algorithms across 8 regional fulfilment centers, reducing stockouts by 34% during peak festive quarter.',
    tags: ['Supply Chain', 'Inventory Economics', 'Operations'],
    impact: [
      'Reduced lead times from 5.4 days to 1.8 days nationwide',
      'Eliminated $680,000 in seasonal dead-stock write-downs',
      'Enhanced gross margin by 310 basis points'
    ]
  }
];

export default function CasesPage({ onOpenJoin, onOpenContact }) {
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'simulator' | 'archive'
  
  // Simulator State
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);

  const activeCase = simulatorCases[selectedCaseIdx];

  const handleSelectOption = (idx) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    const option = activeCase.steps[currentStep].options[idx];
    if (option.correct) {
      setScore(prev => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentStep < activeCase.steps.length - 1) {
      setCurrentStep(prev => prev + 1);
      setSelectedOption(null);
    } else {
      setIsCompleted(true);
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.6 }
      });
    }
  };

  const handleReset = (newCaseIdx = selectedCaseIdx) => {
    setSelectedCaseIdx(newCaseIdx);
    setCurrentStep(0);
    setSelectedOption(null);
    setScore(0);
    setIsCompleted(false);
  };

  return (
    <div className="min-h-screen pt-28 pb-24 text-zinc-100 relative">
      
      {/* Ambient background glow */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-red-600/10 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="absolute inset-0 bg-grid-pattern opacity-25 pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Page Hero Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-red-950/60 border border-red-800/60 text-xs font-mono text-red-400">
            <Briefcase className="w-3.5 h-3.5" />
            <span>KCF CASES & SIMULATOR</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight">
            Real Cases. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-400">
              Measurable Business Impact.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Explore our archive of corporate consulting engagements and test your analytical instincts live on real-world business scenarios.
          </p>

          {/* Section Sub-Nav Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-4">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-5 py-2 rounded-full text-xs font-mono transition-all cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-red-600 text-white font-bold shadow-lg shadow-red-600/30'
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              All Cases ({caseStudies.length + simulatorCases.length})
            </button>
            <button
              onClick={() => setActiveTab('simulator')}
              className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-mono transition-all cursor-pointer ${
                activeTab === 'simulator'
                  ? 'bg-red-600 text-white font-bold shadow-lg shadow-red-600/30'
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <BrainCircuit className="w-3.5 h-3.5" />
              <span>Interactive Simulator</span>
            </button>
            <button
              onClick={() => setActiveTab('archive')}
              className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-mono transition-all cursor-pointer ${
                activeTab === 'archive'
                  ? 'bg-red-600 text-white font-bold shadow-lg shadow-red-600/30'
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Client Case Studies ({caseStudies.length})</span>
            </button>
          </div>
        </div>

        {/* Live Market 50-Stock Ticker Wheel for Valuation & Cases Context */}
        <div className="mb-12 rounded-2xl overflow-hidden border border-zinc-800/90 shadow-2xl bg-[#060609]">
          <StockTickerBanner />
        </div>

        {/* 1. Interactive Consulting Simulator Section */}
        {(activeTab === 'all' || activeTab === 'simulator') && (
          <div className="mb-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800/80 pb-4 mb-8">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest text-red-500 font-bold block">
                  01. INTERACTIVE BENCHMARK
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
                  <span>Live Case Simulator</span>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-red-950/40 text-red-400 border border-red-800/40">
                    INTERACTIVE
                  </span>
                </h2>
              </div>

              {/* Case Selector Switcher */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-zinc-500">SCENARIO:</span>
                <div className="flex gap-1 bg-zinc-900 p-1 rounded-lg border border-zinc-800">
                  {simulatorCases.map((c, idx) => (
                    <button
                      key={c.id}
                      onClick={() => handleReset(idx)}
                      className={`px-3 py-1 rounded text-xs font-mono transition-all cursor-pointer ${
                        selectedCaseIdx === idx
                          ? 'bg-red-600 text-white font-bold'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Case {idx + 1}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Interactive Box */}
            <div className="bg-[#0f0f15] border border-zinc-800 rounded-2xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
              
              {/* Header inside simulator */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-zinc-800 text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-500">CLIENT:</span>
                  <span className="text-white font-bold">{activeCase.client}</span>
                  <span className="text-zinc-600">•</span>
                  <span className="text-red-400">{activeCase.industry}</span>
                  <span className="text-zinc-600 hidden sm:inline">•</span>
                  <span className="text-zinc-400 hidden sm:inline">{activeCase.difficulty}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-zinc-500">PROGRESS:</span>
                  <div className="flex gap-1.5">
                    {activeCase.steps.map((_, idx) => (
                      <span
                        key={idx}
                        className={`w-6 h-1.5 rounded-full ${
                          idx === currentStep
                            ? 'bg-red-500'
                            : idx < currentStep || isCompleted
                            ? 'bg-zinc-400'
                            : 'bg-zinc-800'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {!isCompleted ? (
                <div className="space-y-6">
                  
                  {/* Problem Statement on first step */}
                  {currentStep === 0 && (
                    <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800/80 text-sm text-zinc-300">
                      <span className="text-xs font-mono uppercase tracking-wider text-red-400 font-bold block mb-1">
                        EXECUTIVE BRIEF:
                      </span>
                      {activeCase.problem}
                    </div>
                  )}

                  {/* Step Question */}
                  <div>
                    <span className="text-xs font-mono uppercase tracking-widest text-red-500 font-bold">
                      DECISION POINT {currentStep + 1} OF {activeCase.steps.length}
                    </span>
                    <h3 className="text-lg sm:text-xl font-bold text-white mt-1">
                      {activeCase.steps[currentStep].question}
                    </h3>
                  </div>

                  {/* Options */}
                  <div className="space-y-3 pt-2">
                    {activeCase.steps[currentStep].options.map((option, idx) => {
                      const isSelected = selectedOption === idx;
                      const showResult = selectedOption !== null;

                      let cardStyle = 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700 text-zinc-300';
                      if (showResult) {
                        if (option.correct) {
                          cardStyle = 'bg-emerald-950/30 border-emerald-500/60 text-emerald-100';
                        } else if (isSelected && !option.correct) {
                          cardStyle = 'bg-red-950/30 border-red-500/60 text-red-100';
                        } else {
                          cardStyle = 'opacity-40 bg-zinc-900/30 border-zinc-900 text-zinc-500';
                        }
                      }

                      return (
                        <div
                          key={idx}
                          onClick={() => handleSelectOption(idx)}
                          className={`p-4 sm:p-5 rounded-xl border transition-all duration-200 cursor-pointer text-sm sm:text-base ${cardStyle}`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-6 h-6 rounded-full border border-current flex items-center justify-center shrink-0 mt-0.5 text-xs font-mono font-bold">
                              {String.fromCharCode(65 + idx)}
                            </div>
                            <div className="flex-1">
                              <p className="font-medium">{option.text}</p>
                              
                              {showResult && (isSelected || option.correct) && (
                                <p className={`mt-2 text-xs sm:text-sm font-normal ${
                                  option.correct ? 'text-emerald-300' : 'text-red-300'
                                }`}>
                                  {option.feedback}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Next Step Action */}
                  {selectedOption !== null && (
                    <div className="flex justify-end pt-4">
                      <button
                        onClick={handleNext}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-sm shadow-lg shadow-red-600/30 transition-all cursor-pointer"
                      >
                        <span>{currentStep === activeCase.steps.length - 1 ? 'View Final Evaluation' : 'Proceed to Next Step'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                </div>
              ) : (
                /* Results Screen */
                <div className="text-center py-8 space-y-6">
                  <div className="w-16 h-16 rounded-full bg-red-600/20 border border-red-500/60 flex items-center justify-center mx-auto text-red-400">
                    <Award className="w-8 h-8" />
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-mono uppercase tracking-widest text-zinc-400">
                      CASE EVALUATION COMPLETE
                    </span>
                    <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                      {score === activeCase.steps.length
                        ? 'Distinction: Strategic Leadership Readiness'
                        : score >= 1
                        ? 'Strong Analytical Problem-Solving'
                        : 'Foundational Frameworks in Progress'}
                    </h3>
                    <p className="text-zinc-400 max-w-lg mx-auto text-sm sm:text-base">
                      You scored <span className="text-red-400 font-bold">{score} / {activeCase.steps.length}</span> on {activeCase.client}.
                      {score === activeCase.steps.length 
                        ? ' You demonstrated structured MECE root-cause isolation and executive board presentation skills.' 
                        : ' Solid problem-solving instincts. Join our training sprints to master commercial frameworks.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
                    <button
                      onClick={() => handleReset()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 text-sm font-medium transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Retry Case</span>
                    </button>
                    <button
                      onClick={onOpenJoin}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-bold shadow-lg shadow-red-600/30 transition-all cursor-pointer"
                    >
                      <span>Apply to KCF Consulting</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>
        )}

        {/* 2. Client Case Studies Archive */}
        {(activeTab === 'all' || activeTab === 'archive') && (
          <div className="mb-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800/80 pb-4 mb-8">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest text-red-500 font-bold block">
                  02. ENGAGEMENTS ARCHIVE
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Featured Client Case Studies
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-sm">
                Tangible business outcomes delivered across Enterprise Tech, CleanTech, EdTech & Retail.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
              {caseStudies.map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-2xl bg-[#0e0e14] border border-zinc-800/90 p-6 sm:p-8 flex flex-col justify-between hover:border-red-500/50 hover:shadow-2xl hover:shadow-red-950/20 transition-all duration-300 group"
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

                    <h3 className="text-xl font-bold text-white mb-3 group-hover:text-red-400 transition-colors">
                      {proj.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-zinc-400 mb-6 leading-relaxed">
                      {proj.overview}
                    </p>

                    {/* Key Outcome Highlight */}
                    <div className="p-4 rounded-xl bg-zinc-950/90 border border-zinc-800/90 mb-6">
                      <span className="text-[10px] uppercase font-mono text-zinc-400 block">KEY OUTCOME:</span>
                      <span className="text-lg sm:text-xl font-extrabold text-red-500 mt-0.5 block">
                        {proj.metric}
                      </span>
                    </div>

                    {/* Impact Bullets */}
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

                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
