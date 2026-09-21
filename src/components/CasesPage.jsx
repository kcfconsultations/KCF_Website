import React, { useEffect, useRef, useState } from 'react';
import { Briefcase, BrainCircuit, CheckCircle2, ArrowRight, RefreshCw, Award, Layers } from 'lucide-react';
import confetti from 'canvas-confetti';
import StockTickerBanner from './StockTickerBanner';

import { caseStudies, simulatorCases } from '../data/cases';

export default function CasesPage({ onOpenJoin }) {
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'simulator' | 'archive'
  
  // Simulator State
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const decisionHeadingRef = useRef(null);
  const focusDecision = useRef(false);

  useEffect(() => {
    if (focusDecision.current) {
      decisionHeadingRef.current?.focus({ preventScroll: true });
      focusDecision.current = false;
    }
  }, [currentStep, isCompleted, selectedCaseIdx]);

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
    focusDecision.current = true;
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
    focusDecision.current = true;
    setSelectedCaseIdx(newCaseIdx);
    setCurrentStep(0);
    setSelectedOption(null);
    setScore(0);
    setIsCompleted(false);
  };

  return (
    <div data-page="cases" data-component="cases-page" className="min-h-screen pt-28 pb-24 text-zinc-100 relative">
      
      {/* Ambient background glow */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-red-600/10 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="absolute inset-0 bg-grid-pattern opacity-25 pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Page Hero Header */}
        <header data-part="page-heading" className="text-center max-w-3xl mx-auto mb-12 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-red-950/60 border border-red-800/60 text-xs font-mono text-red-400">
            <Briefcase className="w-3.5 h-3.5" />
            <span>KCF CASES & SIMULATOR</span>
          </div>

          <h1 id="cases-title" className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight">
            Real Cases. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-400">
              Measurable Business Impact.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Explore our archive of corporate consulting engagements and test your analytical instincts live on real-world business scenarios.
          </p>

          {/* Section Sub-Nav Pills */}
          <div role="group" aria-label="Case view filters" data-part="view-filters" className="flex flex-wrap items-center justify-center gap-2 pt-4">
            <button
              aria-pressed={activeTab === 'all'}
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
              aria-pressed={activeTab === 'simulator'}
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
              aria-pressed={activeTab === 'archive'}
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
        </header>

        {/* Static 50-stock ticker wheel for valuation & cases context */}
        <div className="mb-12 rounded-2xl overflow-hidden border border-zinc-800/90 shadow-2xl bg-[#060609]">
          <StockTickerBanner />
        </div>

        {/* 1. Interactive Consulting Simulator Section */}
        {(activeTab === 'all' || activeTab === 'simulator') && (
          <section id="case-simulator" data-component="case-simulator" aria-labelledby="case-simulator-title" className="mb-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800/80 pb-4 mb-8">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest text-red-500 font-bold block">
                  01. INTERACTIVE BENCHMARK
                </span>
                <h2 id="case-simulator-title" className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
                  <span>Live Case Simulator</span>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-red-950/40 text-red-400 border border-red-800/40">
                    INTERACTIVE
                  </span>
                </h2>
              </div>

              {/* Case Selector Switcher */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-zinc-500">SCENARIO:</span>
                <div role="group" aria-label="Simulator scenario" data-part="scenario-selector" className="flex gap-1 bg-zinc-900 p-1 rounded-lg border border-zinc-800">
                  {simulatorCases.map((c, idx) => (
                    <button
                      key={c.id}
                      aria-pressed={selectedCaseIdx === idx}
                      aria-label={`Case ${idx + 1}: ${c.client}`}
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
            <div data-part="scenario" data-scenario={activeCase.id} className="bg-[#0f0f15] border border-zinc-800 rounded-2xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
              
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
                  <div role="progressbar" aria-label="Case completion" aria-valuemin={0} aria-valuemax={activeCase.steps.length} aria-valuenow={isCompleted ? activeCase.steps.length : currentStep} aria-valuetext={isCompleted ? 'Complete' : `Decision ${currentStep + 1} of ${activeCase.steps.length}`} className="flex gap-1.5">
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
                    <h3 id="case-question" ref={decisionHeadingRef} tabIndex={-1} className="text-lg sm:text-xl font-bold text-white mt-1">
                      {activeCase.steps[currentStep].question}
                    </h3>
                  </div>

                  {/* Options */}
                  <div role="group" aria-labelledby="case-question" data-part="answer-options" className="space-y-3 pt-2">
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
                        <button
                          key={idx}
                          type="button"
                          data-part="answer-option"
                          aria-pressed={isSelected}
                          aria-disabled={showResult}
                          aria-labelledby={`case-answer-${idx}`}
                          onClick={() => handleSelectOption(idx)}
                          className={`block w-full text-left p-4 sm:p-5 rounded-xl border transition-all duration-200 cursor-pointer text-sm sm:text-base ${cardStyle}`}
                        >
                          <span className="flex items-start gap-3">
                            <span aria-hidden="true" className="w-6 h-6 rounded-full border border-current flex items-center justify-center shrink-0 mt-0.5 text-xs font-mono font-bold">
                              {String.fromCharCode(65 + idx)}
                            </span>
                            <span className="flex-1">
                              <span id={`case-answer-${idx}`} className="block font-medium">{option.text}</span>
                              
                              {showResult && (isSelected || option.correct) && (
                                <span className={`block mt-2 text-xs sm:text-sm font-normal ${
                                  option.correct ? 'text-emerald-300' : 'text-red-300'
                                }`}>
                                  {option.feedback}
                                </span>
                              )}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <p role="status" className="sr-only">
                    {selectedOption !== null && activeCase.steps[currentStep].options[selectedOption].feedback}
                  </p>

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
                <div data-part="evaluation" className="text-center py-8 space-y-6">
                  <div className="w-16 h-16 rounded-full bg-red-600/20 border border-red-500/60 flex items-center justify-center mx-auto text-red-400">
                    <Award className="w-8 h-8" />
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-mono uppercase tracking-widest text-zinc-400">
                      CASE EVALUATION COMPLETE
                    </span>
                    <h3 ref={decisionHeadingRef} tabIndex={-1} aria-describedby="case-score" className="text-2xl sm:text-3xl font-extrabold text-white">
                      {score === activeCase.steps.length
                        ? 'Distinction: Strategic Leadership Readiness'
                        : score >= 1
                        ? 'Strong Analytical Problem-Solving'
                        : 'Foundational Frameworks in Progress'}
                    </h3>
                    <p id="case-score" className="text-zinc-400 max-w-lg mx-auto text-sm sm:text-base">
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
                      style={{ display: "none" }}
                    >
                      <span>Join The Event</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

            </div>
          </section>
        )}

        {/* 2. Client Case Studies Archive */}
        {(activeTab === 'all' || activeTab === 'archive') && (
          <section id="case-archive" data-component="case-archive" aria-labelledby="case-archive-title" className="mb-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800/80 pb-4 mb-8">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest text-red-500 font-bold block">
                  02. ENGAGEMENTS ARCHIVE
                </span>
                <h2 id="case-archive-title" className="text-2xl sm:text-3xl font-extrabold text-white">
                  Featured Client Case Studies
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-sm">
                Tangible business outcomes delivered across Enterprise Tech, CleanTech, EdTech & Retail.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
              {caseStudies.map((proj) => (
                <article
                  key={proj.id}
                  data-component="case-study-card"
                  data-case={proj.id}
                  aria-labelledby={`case-study-${proj.id}-title`}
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

                    <h3 id={`case-study-${proj.id}-title`} className="text-xl font-bold text-white mb-3 group-hover:text-red-400 transition-colors">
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
                    <ul data-part="impact" className="space-y-2 mb-6">
                      {proj.impact.map((point, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs text-zinc-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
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
          </section>
        )}

      </div>
    </div>
  );
}
