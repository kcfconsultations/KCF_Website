import { api } from '../../../../shared/api/client.js';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BrainCircuit,
  CheckCircle2,
  ArrowRight,
  ArrowUpRight,
  RefreshCw,
  Award,
  Layers,
  Target,
  Activity,
  Sparkles,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import StockTickerBanner from '../../components/StockTickerBanner.jsx';
import CatalystEmberCanvas from '../../components/CatalystEmberCanvas.jsx';
import SectionTitleUnderline from '../../components/SectionTitleUnderline.jsx';
import { useScrollReveal } from '../../hooks/useScrollReveal.js';
import { useEntries, useContent, EventAction, EventLabel } from '../../content/ContentProvider.jsx';

function splitMetric(metric = '') {
  const match = String(metric)
    .trim()
    .match(/^([+$₹€£-]?\d[\d,.]*[%+KMBkmb]*)\s+(.*)$/);
  if (match) {
    return { value: match[1], label: match[2] };
  }
  return { value: metric, label: 'Verified Impact' };
}

function cleanStepQuestion(question = '') {
  return String(question).replace(/^Step\s*\d+\s*:\s*/i, '');
}

export default function CasesPage(props) {
  const cases = useEntries('simulator-case');
  return <CasesContent key={cases.map((c) => c.slug + ':' + c.revisionId).join('|')} {...props} />;
}

function CasesContent() {
  const caseStudies = useEntries('case-study');
  const simulatorCases = useEntries('simulator-case');
  const content = useContent('case-page');

  // 3D Spotlight Headline State (mirrors Home Page Hero.jsx)
  const heroRef = useRef(null);
  const headlineRef = useRef(null);
  const wrapperRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: '35%', y: '50%' });
  const [is3dHovered, setIs3dHovered] = useState(false);
  const [tilt, setTilt] = useState({ x: '0deg', y: '0deg' });
  const [shadows, setShadows] = useState({
    x1: '0px',
    y1: '0px',
    x2: '0px',
    y2: '0px',
    x3: '0px',
    y3: '0px',
  });

  // Dossier Spotlight State
  const [activeDossierIdx, setActiveDossierIdx] = useState(0);

  // Simulator State
  const [evaluation, setEvaluation] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const requestRef = useRef(0);
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const decisionHeadingRef = useRef(null);
  const focusDecision = useRef(false);

  // Scroll Reveal Hooks (mirrors Home Page windows)
  const [simHeaderRef, simHeaderInView] = useScrollReveal({ threshold: 0.1 });
  const [simStageRef, simStageInView] = useScrollReveal({ threshold: 0.08 });
  const [archHeaderRef, archHeaderInView] = useScrollReveal({ threshold: 0.1 });
  const [archStageRef, archStageInView] = useScrollReveal({ threshold: 0.08 });

  const handleHeroMouseMove = useCallback(
    (e) => {
      if (is3dHovered) return;
      if (!headlineRef.current) return;
      const rect = headlineRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setMousePos({ x: `${Math.round(x)}px`, y: `${Math.round(y)}px` });
    },
    [is3dHovered],
  );

  const handleHeadlineMouseMove = useCallback((e) => {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const nx = Math.max(-1, Math.min(1, (x - cx) / cx));
    const ny = Math.max(-1, Math.min(1, (y - cy) / cy));
    const tiltX = -ny * 12;
    const tiltY = nx * 14;
    const sx = -nx * 5;
    const sy = -ny * 5;
    const bx = -nx * 3;
    const by = -ny * 3;

    if (headlineRef.current) {
      headlineRef.current.style.setProperty('--b-x', `${bx.toFixed(2)}px`);
      headlineRef.current.style.setProperty('--b-y', `${by.toFixed(2)}px`);
      headlineRef.current.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
      headlineRef.current.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
      headlineRef.current.style.setProperty('--mouse-x', `${Math.round(x)}px`);
      headlineRef.current.style.setProperty('--mouse-y', `${Math.round(y)}px`);
    }

    setMousePos({ x: `${Math.round(x)}px`, y: `${Math.round(y)}px` });
    setTilt({ x: `${tiltX.toFixed(2)}deg`, y: `${tiltY.toFixed(2)}deg` });
    setShadows({
      x1: `${(sx * 0.4).toFixed(2)}px`,
      y1: `${(sy * 0.4).toFixed(2)}px`,
      x2: `${(sx * 0.8).toFixed(2)}px`,
      y2: `${(sy * 0.8).toFixed(2)}px`,
      x3: `${(sx * 1.5).toFixed(2)}px`,
      y3: `${(sy * 1.5).toFixed(2)}px`,
    });
    setIs3dHovered(true);
  }, []);

  const handleHeadlineMouseLeave = useCallback(() => {
    setIs3dHovered(false);
    setTilt({ x: '0deg', y: '0deg' });
    setShadows({
      x1: '0px',
      y1: '0px',
      x2: '0px',
      y2: '0px',
      x3: '0px',
      y3: '0px',
    });
    if (headlineRef.current) {
      headlineRef.current.style.setProperty('--b-x', '0px');
      headlineRef.current.style.setProperty('--b-y', '0px');
      headlineRef.current.style.setProperty('--tilt-x', '0deg');
      headlineRef.current.style.setProperty('--tilt-y', '0deg');
    }
  }, []);

  const title = content?.title;
  const renderedHeadline = useMemo(() => {
    const raw = (title || 'Real Cases.\nMeasurable Business Impact.').replace(/\r\n/g, '\n');
    const lines = raw.split('\n').filter(Boolean);

    const renderWithAccent = (text) => {
      const match = text.match(/(.*?)\b(Business)\b(.*)/is);
      if (match) {
        const [, before, accent, after] = match;
        return (
          <>
            {before && <span className="spotlight-text">{before}</span>}
            <span className="accent-spot inline-block" data-part="accent-spot">
              {accent}
            </span>
            {after && <span className="spotlight-text">{after}</span>}
          </>
        );
      }
      return <span className="spotlight-text">{text}</span>;
    };

    if (lines.length >= 2) {
      return (
        <>
          <span className="block">{renderWithAccent(lines[0])}</span>
          <span className="inline-block mt-1">
            {renderWithAccent(lines.slice(1).join(' '))}
          </span>
        </>
      );
    }
    return renderWithAccent(raw);
  }, [title]);

  useEffect(() => {
    if (focusDecision.current) {
      decisionHeadingRef.current?.focus({ preventScroll: true });
      focusDecision.current = false;
    }
  }, [currentStep, isCompleted, selectedCaseIdx]);

  const activeCase = simulatorCases[selectedCaseIdx] || simulatorCases[0];

  const handleSelectOption = async (idx) => {
    if (selectedOption !== null || pending) return;
    if (!activeCase.revisionId) {
      setError('The simulator is temporarily unavailable. Please try again when the connection is restored.');
      return;
    }
    const request = ++requestRef.current;
    setPending(true);
    setError('');
    try {
      const result = await api('/public/simulators/' + activeCase.slug + '/evaluate', {
        method: 'POST',
        body: JSON.stringify({
          revisionId: activeCase.revisionId,
          step: currentStep,
          option: idx,
        }),
      });
      if (request !== requestRef.current) return;
      setEvaluation(result);
      setSelectedOption(idx);
      if (result.correct) setScore((prev) => prev + 1);
    } catch (e) {
      if (request === requestRef.current) setError(e.message);
    } finally {
      if (request === requestRef.current) setPending(false);
    }
  };

  const handleNext = () => {
    focusDecision.current = true;
    if (currentStep < activeCase.steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
      setSelectedOption(null);
      setEvaluation(null);
    } else {
      setIsCompleted(true);
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.6 },
      });
    }
  };

  const handleReset = (newCaseIdx = selectedCaseIdx) => {
    requestRef.current++;
    setPending(false);
    setEvaluation(null);
    setError('');
    focusDecision.current = true;
    setSelectedCaseIdx(newCaseIdx);
    setCurrentStep(0);
    setSelectedOption(null);
    setScore(0);
    setIsCompleted(false);
  };

  useEffect(
    () => () => {
      requestRef.current++;
    },
    [],
  );

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const safeDossierIdx = activeDossierIdx < caseStudies.length ? activeDossierIdx : 0;

  return (
    <div data-page="cases" data-component="cases-page" className="min-h-screen bg-[#070709] text-zinc-100 relative">
      {/* =====================================================================
          WINDOW 1: ARCHITECTURAL HERO & IMPACT TELEMETRY MATRIX
          ===================================================================== */}
      <section
        ref={heroRef}
        onMouseMove={handleHeroMouseMove}
        data-part="page-heading"
        aria-labelledby="cases-title"
        className="relative flex flex-col justify-between overflow-hidden pt-28 lg:min-h-[100svh] lg:pt-24"
      >
        {/* Interactive Ember & Synapse Background Canvas (Matches Home Page) */}
        <CatalystEmberCanvas className="z-0" />

        {/* Ambient Lighting */}
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[140px] pointer-events-none -z-10" />
        <div className="absolute bottom-16 right-10 w-[420px] h-[420px] bg-amber-600/5 rounded-full blur-[130px] pointer-events-none -z-10" />
        <div className="absolute inset-0 bg-grid-pattern opacity-30 pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10 my-auto py-8 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Column: 3D Spotlight Headline & Direct Actions */}
            <div className="lg:col-span-7 flex flex-col items-start text-left gap-6">
              <div className="sr-only">
                <span>{content.overline}</span>
                <p>{content.description}</p>
              </div>

              {/* 3D Mouse-Illuminated Spotlight Headline */}
              <div
                ref={wrapperRef}
                onMouseEnter={handleHeadlineMouseMove}
                onMouseMove={handleHeadlineMouseMove}
                onMouseLeave={handleHeadlineMouseLeave}
                className="spotlight-headline-wrapper w-full max-w-2xl"
              >
                <h1
                  ref={headlineRef}
                  id="cases-title"
                  className={`spotlight-headline font-['Syne',sans-serif] text-4xl sm:text-5xl lg:text-[54px] lg:leading-[62px] font-extrabold tracking-tight leading-[1.08] max-w-2xl cursor-crosshair relative select-none ${
                    is3dHovered ? 'is-3d-hovered' : ''
                  }`}
                  style={{
                    '--mouse-x': mousePos.x,
                    '--mouse-y': mousePos.y,
                    '--tilt-x': tilt.x,
                    '--tilt-y': tilt.y,
                    '--shadow-x1': shadows.x1,
                    '--shadow-y1': shadows.y1,
                    '--shadow-x2': shadows.x2,
                    '--shadow-y2': shadows.y2,
                    '--shadow-x3': shadows.x3,
                    '--shadow-y3': shadows.y3,
                    '--b-x': '0px',
                    '--b-y': '0px',
                  }}
                >
                  {renderedHeadline}
                </h1>
              </div>

              {/* Action Buttons & Status Pill */}
              <div data-part="view-filters" className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => scrollToSection('case-simulator')}
                  className="group inline-flex items-center gap-3 px-6 py-3.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-sm sm:text-base transition-all duration-200 shadow-xl shadow-red-600/30 hover:shadow-red-600/50 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                >
                  <BrainCircuit className="w-4 h-4" />
                  <span>Enter War-Room</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('case-archive')}
                  className="group inline-flex items-center gap-2.5 px-5 py-3.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800/90 border border-zinc-800 hover:border-zinc-700 text-zinc-200 font-mono text-xs sm:text-sm font-semibold tracking-wide transition-all cursor-pointer"
                >
                  <Layers className="w-4 h-4 text-red-400" />
                  <span>Client Dossiers ({caseStudies.length})</span>
                </button>
              </div>
            </div>

            {/* Right Column: Interactive Mandate Telemetry Bento */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-[#0c0c11]/90 backdrop-blur-xl border border-zinc-800/90 p-5 sm:p-6 shadow-2xl relative overflow-hidden">
                <div className="absolute -top-16 -right-16 w-44 h-44 bg-red-600/15 rounded-full blur-[70px] pointer-events-none" />

                {/* Console Top Bar */}
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-zinc-800/80">
                  <div className="flex items-center gap-2">
                    <Activity className="w-3.5 h-3.5 text-red-500" />
                    <span className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-zinc-300">
                      Mandate Telemetry
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-red-400 bg-red-950/40 border border-red-800/40 px-2 py-0.5 rounded">
                    {caseStudies.length} VERIFIED OUTCOMES
                  </span>
                </div>

                {/* 2x2 High-Contrast Metric Bento */}
                <div className="grid grid-cols-2 gap-3">
                  {caseStudies.slice(0, 4).map((proj, idx) => {
                    const { value, label } = splitMetric(proj.metric);
                    const isFocused = safeDossierIdx === idx;
                    return (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => {
                          setActiveDossierIdx(idx);
                          scrollToSection('case-archive');
                        }}
                        className={`text-left p-3.5 sm:p-4 rounded-xl border transition-all duration-200 cursor-pointer group flex flex-col justify-between ${
                          isFocused
                            ? 'bg-gradient-to-br from-[#160b0e] to-[#0c0c11] border-red-500/50 shadow-lg shadow-red-950/20'
                            : 'bg-[#09090d] border-zinc-800/80 hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-2">
                          <span className="text-[10px] font-mono font-bold text-zinc-500">
                            0{idx + 1}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-red-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </div>
                        <div>
                          <div className="text-2xl sm:text-3xl font-black text-white font-heading tracking-tight group-hover:text-red-400 transition-colors">
                            {value}
                          </div>
                          <div className="text-[11px] font-mono text-red-400 font-semibold truncate mt-0.5">
                            {label}
                          </div>
                          <div className="text-[10px] text-zinc-400 truncate mt-0.5">
                            {proj.client}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Active Simulator Status Bar */}
                {activeCase && (
                  <div className="mt-4 pt-3.5 border-t border-zinc-800/80 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Terminal className="w-3.5 h-3.5 text-red-400 shrink-0" />
                      <span className="text-[11px] font-mono text-zinc-400 truncate">
                        SIMULATOR: <strong className="text-zinc-200">{activeCase.client}</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => scrollToSection('case-simulator')}
                      className="text-[11px] font-mono font-bold text-red-400 hover:text-red-300 shrink-0 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Launch</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Full-Bleed Architectural Market Ticker Docked to Hero Floor */}
        <div className="w-full border-t border-zinc-900/90 bg-[#060609] relative z-10">
          <StockTickerBanner />
        </div>
      </section>

      {/* =====================================================================
          WINDOW 2: STRATEGY WAR-ROOM SIMULATOR (2-Column Tactical Split)
          ===================================================================== */}
      {activeCase && (
        <section
          id="case-simulator"
          data-component="case-simulator"
          aria-labelledby="case-simulator-title"
          className="relative min-h-[100svh] flex flex-col justify-center py-10 sm:py-14 bg-[#070709] border-t border-zinc-900/90 overflow-hidden"
        >
          {/* Ambient Lighting */}
          <div className="absolute top-1/3 left-1/4 w-[550px] h-[550px] bg-red-600/5 rounded-full blur-[170px] pointer-events-none" />
          <div className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] bg-amber-600/5 rounded-full blur-[160px] pointer-events-none" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
            {/* Section Header (Matches Home Page Section Headers) */}
            <div
              ref={simHeaderRef}
              className={`flex flex-col md:flex-row md:items-center justify-between mb-8 gap-5 border-b border-zinc-800/70 pb-6 scroll-reveal ${
                simHeaderInView ? 'is-revealed' : ''
              }`}
            >
              <div>
                <h2 id="case-simulator-title" className="section-title text-2xl sm:text-3xl lg:text-4xl">
                  Strategy War-Room <span className="text-zinc-600 font-light mx-2">•</span>{' '}
                  <span className="section-title-accent whitespace-nowrap">
                    {content.copy?.simulatorTitle || 'Live Case Simulator'}
                  </span>
                </h2>
                <SectionTitleUnderline />
              </div>

              {/* Scenario Switcher Pills (Matches StrategicDomainsAccordion Pills) */}
              <div
                role="group"
                aria-label="Simulator scenario"
                data-part="scenario-selector"
                className="flex flex-wrap items-center gap-2"
              >
                {simulatorCases.map((c, idx) => {
                  const isCurrent = selectedCaseIdx === idx;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={isCurrent}
                      aria-label={`Case ${idx + 1}: ${c.client}`}
                      onClick={() => handleReset(idx)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-mono transition-all duration-200 cursor-pointer flex items-center gap-2 ${
                        isCurrent
                          ? 'border border-red-500/80 bg-red-600/25 text-red-100 shadow-[0_0_14px_rgba(255,46,46,0.3)] font-bold'
                          : 'border border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                      }`}
                    >
                      <span className="text-[10px] opacity-75">0{idx + 1}</span>
                      <span>{c.client}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2-Column Split War-Room Console */}
            <div
              ref={simStageRef}
              data-part="scenario"
              data-scenario={activeCase.id}
              className={`grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch scroll-reveal ${
                simStageInView ? 'is-revealed' : ''
              }`}
            >
              {/* Left Column (4 Cols): Mission Brief & Step Telemetry HUD */}
              <div className="lg:col-span-4 flex flex-col justify-between p-6 sm:p-7 rounded-2xl bg-[#0c0c11] border border-zinc-800/90 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-52 h-52 bg-red-600/10 rounded-full blur-[80px] pointer-events-none" />

                <div className="relative z-10 space-y-5">
                  {/* Mandate Metadata */}
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-zinc-800/80">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-red-400">
                      SCENARIO // 0{selectedCaseIdx + 1}
                    </span>
                    <span className="px-2.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-zinc-300">
                      {activeCase.difficulty}
                    </span>
                  </div>

                  {/* Client & Sector */}
                  <div>
                    <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider block">
                      {activeCase.industry}
                    </span>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-white font-heading mt-0.5">
                      {activeCase.client}
                    </h3>
                  </div>

                  {/* Concise Executive Brief */}
                  <div className="p-4 rounded-xl bg-[#08080c] border-l-2 border-l-red-500 border border-zinc-800/80">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Target className="w-3.5 h-3.5 text-red-400" />
                      <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-red-400">
                        Mandate Brief
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed font-normal">
                      {activeCase.problem}
                    </p>
                  </div>
                </div>

                {/* Step Progress Telemetry HUD */}
                <div className="relative z-10 pt-6 mt-6 border-t border-zinc-800/80 space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-zinc-400">DECISION TELEMETRY</span>
                    <span className="text-red-400 font-bold">
                      SCORE: {score}/{activeCase.steps.length}
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label="Case completion"
                    aria-valuemin={0}
                    aria-valuemax={activeCase.steps.length}
                    aria-valuenow={isCompleted ? activeCase.steps.length : currentStep}
                    aria-valuetext={
                      isCompleted
                        ? 'Complete'
                        : `Decision ${currentStep + 1} of ${activeCase.steps.length}`
                    }
                    className="grid gap-2"
                    style={{
                      gridTemplateColumns: `repeat(${activeCase.steps.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {activeCase.steps.map((_, idx) => {
                      const isDone = idx < currentStep || isCompleted;
                      const isActiveStep = idx === currentStep && !isCompleted;
                      return (
                        <div key={idx} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                              isActiveStep
                                ? 'bg-red-500 shadow-[0_0_10px_#ef4444]'
                                : isDone
                                ? 'bg-emerald-500/80'
                                : 'bg-zinc-800'
                            }`}
                          />
                          <span
                            className={`block text-[10px] font-mono ${
                              isActiveStep
                                ? 'text-white font-bold'
                                : isDone
                                ? 'text-emerald-400'
                                : 'text-zinc-500'
                            }`}
                          >
                            NODE 0{idx + 1}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column (8 Cols): Interactive Decision Matrix */}
              <div className="lg:col-span-8 flex flex-col justify-between p-6 sm:p-8 rounded-2xl bg-[#0c0c11] border border-zinc-800/90 shadow-2xl relative overflow-hidden">
                {!isCompleted ? (
                  <div className="flex flex-col justify-between h-full space-y-6">
                    {/* Question Header */}
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.18em] text-red-400 font-bold">
                          <BrainCircuit className="w-3.5 h-3.5" />
                          <span>
                            DECISION NODE 0{currentStep + 1} // 0{activeCase.steps.length}
                          </span>
                        </span>
                        {selectedOption !== null && (
                          <span className="text-[11px] font-mono text-emerald-400">
                            EVALUATED
                          </span>
                        )}
                      </div>

                      <h3
                        id="case-question"
                        ref={decisionHeadingRef}
                        tabIndex={-1}
                        className="text-lg sm:text-xl lg:text-2xl font-bold text-white font-heading leading-snug"
                      >
                        {cleanStepQuestion(activeCase.steps[currentStep].question)}
                      </h3>
                    </div>

                    {/* Interactive Answer Cards */}
                    <div
                      role="group"
                      aria-labelledby="case-question"
                      data-part="answer-options"
                      className="space-y-3 my-auto"
                    >
                      {activeCase.steps[currentStep].options.map((option, idx) => {
                        const isSelected = selectedOption === idx;
                        const showResult = selectedOption !== null;
                        const isCorrect = idx === evaluation?.correctOption;

                        let cardStyle =
                          'bg-[#09090d] border-zinc-800/90 hover:border-zinc-700 hover:bg-[#0e0e14] text-zinc-200';
                        let badgeStyle = 'bg-zinc-900 border-zinc-700 text-zinc-400';

                        if (showResult) {
                          if (isCorrect) {
                            cardStyle =
                              'bg-emerald-950/25 border-emerald-500/60 text-emerald-100 shadow-lg shadow-emerald-950/20';
                            badgeStyle = 'bg-emerald-500/20 border-emerald-400 text-emerald-300';
                          } else if (isSelected && !isCorrect) {
                            cardStyle =
                              'bg-red-950/25 border-red-500/60 text-red-100 shadow-lg shadow-red-950/20';
                            badgeStyle = 'bg-red-500/20 border-red-400 text-red-300';
                          } else {
                            cardStyle = 'opacity-40 bg-[#08080b] border-zinc-900 text-zinc-500';
                          }
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            data-part="answer-option"
                            aria-pressed={isSelected}
                            aria-disabled={showResult || pending}
                            disabled={pending}
                            aria-labelledby={`case-answer-${idx}`}
                            onClick={() => handleSelectOption(idx)}
                            className={`block w-full text-left p-4 sm:p-5 rounded-xl border transition-all duration-200 cursor-pointer ${cardStyle}`}
                          >
                            <span className="flex items-start gap-3.5">
                              <span
                                aria-hidden="true"
                                className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 text-xs font-mono font-bold transition-colors ${badgeStyle}`}
                              >
                                {String.fromCharCode(65 + idx)}
                              </span>
                              <span className="flex-1">
                                <span
                                  id={`case-answer-${idx}`}
                                  className="block text-sm sm:text-base font-medium leading-snug"
                                >
                                  {option.text}
                                </span>

                                {showResult && (isSelected || isCorrect) && (
                                  <span
                                    className={`block mt-2.5 pt-2 border-t text-xs font-mono leading-relaxed ${
                                      isCorrect
                                        ? 'border-emerald-500/20 text-emerald-300'
                                        : 'border-red-500/20 text-red-300'
                                    }`}
                                  >
                                    {isSelected ? evaluation?.feedback : evaluation?.correctFeedback}
                                  </span>
                                )}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Accessible Status & Action Bar */}
                    <div className="pt-4 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-4">
                      <p role="status" className={error ? 'text-xs font-mono text-red-400' : 'sr-only'}>
                        {error || (selectedOption !== null ? evaluation?.feedback : '')}
                      </p>

                      <div className="flex items-center gap-3 ml-auto">
                        <button
                          type="button"
                          onClick={() => handleReset(selectedCaseIdx)}
                          className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-mono text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                        >
                          Reset
                        </button>

                        {selectedOption !== null && (
                          <button
                            type="button"
                            onClick={handleNext}
                            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs sm:text-sm font-mono uppercase tracking-wider shadow-lg shadow-red-600/30 transition-all cursor-pointer"
                          >
                            <span>
                              {currentStep === activeCase.steps.length - 1
                                ? 'View Final Evaluation'
                                : 'Proceed to Next Step'}
                            </span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Compact Boardroom Verdict Screen */
                  <div
                    data-part="evaluation"
                    className="my-auto py-6 flex flex-col items-center text-center space-y-6"
                  >
                    <div className="w-16 h-16 rounded-2xl bg-red-600/15 border border-red-500/40 flex items-center justify-center text-red-400 shadow-[0_0_25px_rgba(239,68,68,0.25)]">
                      <Award className="w-8 h-8" />
                    </div>

                    <div className="space-y-2 max-w-lg">
                      <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-red-400 font-bold">
                        SIMULATION VERDICT // {score} OF {activeCase.steps.length} VERIFIED
                      </span>
                      <h3
                        ref={decisionHeadingRef}
                        tabIndex={-1}
                        aria-describedby="case-score"
                        className="text-2xl sm:text-3xl font-extrabold text-white font-heading"
                      >
                        {score === activeCase.steps.length
                          ? content.copy.perfectTitle
                          : score >= 1
                          ? content.copy.partialTitle
                          : content.copy.zeroTitle}
                      </h3>
                      <p id="case-score" className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                        You scored{' '}
                        <span className="text-red-400 font-bold">
                          {score} / {activeCase.steps.length}
                        </span>{' '}
                        on {activeCase.client}.{' '}
                        {score === activeCase.steps.length
                          ? content.copy.perfectFeedback
                          : content.copy.partialFeedback}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => handleReset()}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-200 text-xs font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Retry Case</span>
                      </button>

                      <EventAction className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-mono font-bold uppercase tracking-wider shadow-lg shadow-red-600/30 transition-all cursor-pointer">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{<EventLabel />}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </EventAction>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          WINDOW 3: INTERACTIVE CLIENT DOSSIER DECK (Spotlight + Index Stack)
          ===================================================================== */}
      <section
        id="case-archive"
        data-component="case-archive"
        aria-labelledby="case-archive-title"
        className="relative min-h-[100svh] flex flex-col justify-center py-10 sm:py-14 bg-[#09090b] border-t border-zinc-900/90 overflow-hidden"
      >
        {/* Ambient Lighting */}
        <div className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[450px] bg-red-600/5 rounded-full blur-[170px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
          {/* Section Header (Matches Home Page) */}
          <div
            ref={archHeaderRef}
            className={`flex flex-col md:flex-row md:items-center justify-between mb-8 gap-5 border-b border-zinc-800/70 pb-6 scroll-reveal ${
              archHeaderInView ? 'is-revealed' : ''
            }`}
          >
            <div>
              <h2 id="case-archive-title" className="section-title text-2xl sm:text-3xl lg:text-4xl">
                Client Dossiers <span className="text-zinc-600 font-light mx-2">•</span>{' '}
                <span className="section-title-accent whitespace-nowrap">
                  {content.copy?.archiveTitle || 'Verified Impact'}
                </span>
              </h2>
              <SectionTitleUnderline />
            </div>

            {/* Quick Dossier Selector Pills */}
            <div
              role="group"
              aria-label="Client dossier selector"
              className="flex flex-wrap gap-1.5"
            >
              {caseStudies.map((proj, idx) => {
                const isSelected = safeDossierIdx === idx;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setActiveDossierIdx(idx)}
                    className={`px-3 py-1 text-xs rounded-full font-mono transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? 'border border-red-500/80 bg-red-600/25 text-red-100 shadow-[0_0_12px_rgba(255,46,46,0.3)] font-semibold'
                        : 'border border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                    }`}
                  >
                    0{idx + 1} · {proj.client.split(' ').slice(0, 2).join(' ')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Asymmetric Spotlight Stage:
              1 Active Expanded Dossier (Left 7 Cols) + 3 Compact Metric Selector Cards (Right 5 Cols).
              All 4 remain semantic <article> nodes in DOM, eliminating 75% of simultaneous text clutter. */}
          <div
            ref={archStageRef}
            className={`grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch scroll-reveal ${
              archStageInView ? 'is-revealed' : ''
            }`}
          >
            {caseStudies.map((proj, idx) => {
              const isSelected = safeDossierIdx === idx;
              const { value: metricValue, label: metricLabel } = splitMetric(proj.metric);
              const inactiveSpanRows = Math.max(1, caseStudies.length - 1);

              return (
                <article
                  key={proj.id}
                  data-component="case-study-card"
                  data-case={proj.id}
                  aria-labelledby={`case-study-${proj.id}-title`}
                  style={
                    isSelected
                      ? { gridRow: `1 / span ${inactiveSpanRows}` }
                      : undefined
                  }
                  className={
                    isSelected
                      ? 'lg:col-start-1 lg:col-span-7 rounded-2xl bg-[#0c0c11] border border-red-500/45 p-6 sm:p-8 flex flex-col justify-between shadow-2xl shadow-red-950/15 relative overflow-hidden transition-all duration-300'
                      : 'relative lg:col-start-8 lg:col-span-5 rounded-2xl bg-[#0a0a0f]/80 border border-zinc-800/85 hover:border-zinc-700 hover:bg-[#0d0d13] p-4 sm:p-5 flex flex-col justify-between cursor-pointer transition-all duration-200 group'
                  }
                >
                  {isSelected ? (
                    /* EXPANDED SPOTLIGHT DOSSIER (Active Case) */
                    <>
                      <div className="absolute -top-24 -right-24 w-72 h-72 bg-red-600/10 rounded-full blur-[100px] pointer-events-none" />

                      <div className="relative z-10 space-y-6">
                        {/* Top Metadata Row */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-zinc-800/80">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded bg-red-950/60 border border-red-800/60 text-[10px] font-mono font-bold text-red-300 uppercase tracking-widest">
                              DOSSIER // 0{idx + 1}
                            </span>
                            <span className="text-xs font-mono text-zinc-400">
                              {proj.industry}
                            </span>
                          </div>
                          <span className="text-xs font-mono font-bold text-red-400">
                            {proj.client}
                          </span>
                        </div>

                        {/* Giant Visual Metric Callout */}
                        <div className="p-5 rounded-2xl bg-[#08080c] border border-zinc-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div>
                            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400 block">
                              VERIFIED OUTCOME
                            </span>
                            <div className="text-3xl sm:text-4xl lg:text-5xl font-black font-heading section-title-accent tracking-tight mt-1">
                              {metricValue}
                            </div>
                          </div>
                          <div className="sm:text-right">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-xs font-mono font-semibold text-red-300">
                              <ShieldCheck className="w-3.5 h-3.5 text-red-400" />
                              <span>{metricLabel}</span>
                            </span>
                          </div>
                        </div>

                        {/* Mandate Title & Concise 1-Line Summary */}
                        <div>
                          <h3
                            id={`case-study-${proj.id}-title`}
                            className="text-xl sm:text-2xl font-extrabold text-white font-heading leading-snug"
                          >
                            {proj.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed">
                            {proj.overview}
                          </p>
                        </div>

                        {/* 3 Compact Visual Impact Chips (Replaces Text-Heavy Bullet List) */}
                        <div>
                          <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-400 font-bold block mb-2.5">
                            EXECUTION HIGHLIGHTS
                          </span>
                          <ul
                            data-part="impact"
                            className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                          >
                            {proj.impact.map((point, pIdx) => (
                              <li
                                key={pIdx}
                                className="p-3 rounded-xl bg-[#08080c] border border-zinc-800/80 flex flex-col justify-between gap-2"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-mono font-bold text-red-400">
                                    0{pIdx + 1}
                                  </span>
                                  <CheckCircle2 className="w-3.5 h-3.5 text-red-500" />
                                </div>
                                <span className="text-xs text-zinc-300 leading-snug font-medium">
                                  {point}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Bottom Tags & Next Dossier Trigger */}
                      <div className="relative z-10 pt-5 mt-6 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap gap-1.5">
                          {proj.tags.map((tag, tIdx) => (
                            <span
                              key={tIdx}
                              className="text-[10px] font-mono text-zinc-300 bg-zinc-900 border border-zinc-800 px-2.5 py-0.5 rounded-full"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveDossierIdx((idx + 1) % caseStudies.length)}
                          className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                        >
                          <span>Next Dossier</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  ) : (
                    /* COMPACT SELECTOR CARD (Inactive Case — Ultra Low Text) */
                    <>
                      <div className="flex items-center justify-between gap-4 h-full">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-mono font-bold text-zinc-500 px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800">
                              0{idx + 1}
                            </span>
                            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 truncate">
                              {proj.industry}
                            </span>
                          </div>

                          <h3
                            id={`case-study-${proj.id}-title`}
                            className="text-sm sm:text-base font-bold text-white font-heading truncate group-hover:text-red-300 transition-colors"
                          >
                            {proj.title}
                          </h3>

                          <div className="text-[11px] font-mono text-zinc-400 truncate mt-0.5">
                            {proj.client}
                          </div>
                        </div>

                        <div className="text-right shrink-0 pl-3 border-l border-zinc-800/80">
                          <div className="text-lg sm:text-xl font-black text-red-400 font-heading tracking-tight">
                            {metricValue}
                          </div>
                          <div className="text-[10px] font-mono text-zinc-400 max-w-[110px] truncate">
                            {metricLabel}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        aria-labelledby={`case-study-${proj.id}-title`}
                        onClick={() => setActiveDossierIdx(idx)}
                        className="absolute inset-0 z-10 rounded-2xl cursor-pointer focus-visible:outline-offset-[-4px]"
                      />
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

