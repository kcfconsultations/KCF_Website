import React, { useState } from 'react';
import { BrainCircuit, Award, ArrowRight, RefreshCw } from 'lucide-react';
import confetti from 'canvas-confetti';

const cases = [
  {
    id: 1,
    client: 'VoltDrive EV Charging',
    industry: 'CleanTech / Infrastructure',
    problem: 'VoltDrive has expanded to 350 urban stations, but station operating margin plummeted from +18% to -4% over the last two quarters.',
    steps: [
      {
        question: 'Step 1: How do you structure the initial root-cause diagnosis using a MECE approach?',
        options: [
          {
            text: 'Immediately recommend running an aggressive social media discount campaign.',
            correct: false,
            feedback: 'Premature recommendation without diagnosing the revenue vs. cost drivers first.'
          },
          {
            text: 'Deconstruct Operating Margin into Revenue Drivers (Utilization Rate × Tariff/kWh) vs. Cost Drivers (Grid Electricity Demand Fees + Maintenance Downtime).',
            correct: true,
            feedback: 'Spot on! This cleanly isolates price, volume, variable electricity costs, and fixed overhead.'
          },
          {
            text: 'Cut all field technician maintenance staff to quickly reduce fixed costs.',
            correct: false,
            feedback: 'Dangerous! Cutting maintenance increases charger downtime and exacerbates revenue loss.'
          }
        ]
      },
      {
        question: 'Step 2: Analysis shows Station Utilization is steady at 65%, but electricity peak-demand surcharges surged by 42%. What is your strategic hypothesis?',
        options: [
          {
            text: 'Drivers are charging primarily during local utility peak hours (4 PM - 9 PM) triggering steep surge tariffs that VoltDrive absorbs.',
            correct: true,
            feedback: 'Exact analytical insight. Peak demand charges from local utilities are eroding unit economics.'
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
  }
];

export default function CaseSimulator({ onOpenJoin }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const activeCase = cases[0];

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
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  };

  const handleReset = () => {
    setCurrentStep(0);
    setSelectedOption(null);
    setScore(0);
    setIsCompleted(false);
  };

  return (
    <section id="simulator" data-component="legacy-case-simulator" aria-labelledby="legacy-simulator-title" className="relative py-20 lg:py-28 bg-[#09090d] border-t border-zinc-800/80">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-950/60 border border-red-800/60 text-xs font-mono text-red-400 mb-4">
            <BrainCircuit className="w-3.5 h-3.5" />
            <span>INTERACTIVE CONSULTING SIMULATOR</span>
          </div>
          <h2 id="legacy-simulator-title" className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white">
            Think Like a KCF Consultant
          </h2>
          <p className="text-zinc-400 mt-3 text-base sm:text-lg">
            Test your problem-solving instincts on a real-world strategy challenge. Can you crack the case?
          </p>
        </div>

        {/* Interactive Case Container */}
        <div className="bg-[#0f0f15] border border-zinc-800 rounded-2xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
          
          {/* Subtle Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-zinc-800 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="text-zinc-500">CLIENT:</span>
              <span className="text-white font-bold">{activeCase.client}</span>
              <span className="text-zinc-600">•</span>
              <span className="text-red-400">{activeCase.industry}</span>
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
                <h3 id="legacy-case-question" className="text-lg sm:text-xl font-bold text-white mt-1">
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
                    <button
                      key={idx}
                      type="button"
                      data-part="answer-option"
                      aria-label={option.text}
                      aria-pressed={isSelected}
                      aria-disabled={showResult}
                      onClick={() => handleSelectOption(idx)}
                      className={`block w-full text-left p-4 sm:p-5 rounded-xl border transition-all duration-200 cursor-pointer text-sm sm:text-base ${cardStyle}`}
                    >
                      <span className="flex items-start gap-3">
                        <span aria-hidden="true" className="w-6 h-6 rounded-full border border-current flex items-center justify-center shrink-0 mt-0.5 text-xs font-mono font-bold">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="flex-1">
                          <span className="block font-medium">{option.text}</span>
                          
                          {/* Feedback text */}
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

              {/* Next Step Action */}
              {selectedOption !== null && (
                <div className="flex justify-end pt-4">
                  <button
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-sm shadow-lg shadow-red-600/30 transition-all cursor-pointer"
                  >
                    <span>{currentStep === activeCase.steps.length - 1 ? 'View Final Assessment' : 'Proceed to Next Step'}</span>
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
                <span className="text-xs font-mono uppercase tracking-widest text-zinc-400">CASE EVALUATION COMPLETE</span>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                  {score === 3 ? 'Senior Associate Readiness!' : score >= 2 ? 'Strong Strategic Intuition' : 'Analytical Foundation in Progress'}
                </h3>
                <p className="text-zinc-400 max-w-lg mx-auto text-sm sm:text-base">
                  You scored <span className="text-red-400 font-bold">{score} / {activeCase.steps.length}</span>. 
                  {score === 3 
                    ? ' You demonstrated structured MECE thinking, targeted root-cause analysis, and executive level recommendation.' 
                    : ' You have good problem-solving instincts. Join our training sprints to sharpen your frameworks.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 text-sm font-medium transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Try Again</span>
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

      </div>
    </section>
  );
}
