import React, { useState } from 'react';
import { X, CheckCircle2, ArrowRight, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';

const tracks = [
  {
    id: 'strategy',
    title: 'Strategy Consultant',
    badge: 'Core Consulting',
    desc: 'Work on live client engagements, solve complex market entry & operational cases.'
  },
  {
    id: 'analyst',
    title: 'Business & Financial Analyst',
    badge: 'Quant & Modeling',
    desc: 'Perform 3-statement financial modeling, data synthesis, and valuation.'
  },
  {
    id: 'case_comp',
    title: 'Case Competition Lead',
    badge: 'Competitive Circuit',
    desc: 'Represent KCF at national & international podium business hackathons.'
  },
  {
    id: 'innovation',
    title: 'Venture & Innovation Fellow',
    badge: 'Incubator & R&D',
    desc: 'Author industry whitepapers, research AI strategy, and build zero-to-one ventures.'
  }
];

export default function JoinModal({ isOpen, onClose }) {
  const [selectedTrack, setSelectedTrack] = useState('strategy');
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    year: 'Class of 2027',
    major: '',
    motivation: '',
    linkedin: ''
  });
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsSubmitted(true);
    confetti({
      particleCount: 100,
      spread: 80,
      origin: { y: 0.5 }
    });
  };

  const handleReset = () => {
    setIsSubmitted(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div 
        className="relative w-full max-w-2xl bg-[#0c0c11] border border-zinc-700/80 rounded-2xl p-6 sm:p-8 shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Top Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-32 bg-red-600/15 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-start justify-between pb-4 border-b border-zinc-800 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-red-400 font-bold mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>COHORT RECRUITMENT // 2026</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
              Join Katalyst Consulting Forum
            </h3>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isSubmitted ? (
          <form onSubmit={handleSubmit} className="space-y-6 pt-6 relative z-10">
            
            {/* Step 1: Track Selection */}
            <div>
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 font-bold block mb-2">
                1. Select Desired Specialization Track:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {tracks.map((track) => {
                  const isSelected = selectedTrack === track.id;
                  return (
                    <div
                      key={track.id}
                      onClick={() => setSelectedTrack(track.id)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer text-left ${
                        isSelected
                          ? 'bg-red-950/30 border-red-500 text-white shadow-md shadow-red-950/40'
                          : 'bg-zinc-900/60 border-zinc-800/80 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-xs font-bold text-white">{track.title}</span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-red-400">
                          {track.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 leading-tight">
                        {track.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Personal Information */}
            <div className="space-y-4">
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 font-bold block">
                2. Candidate Credentials:
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Full Name</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alex Morgan"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="alex@university.edu"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Major / Degree</label>
                  <input
                    type="text"
                    required
                    placeholder="Economics / Engineering / CS"
                    value={formData.major}
                    onChange={(e) => setFormData({ ...formData, major: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Expected Graduation</label>
                  <select
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-red-500"
                  >
                    <option value="Class of 2026">Class of 2026</option>
                    <option value="Class of 2027">Class of 2027</option>
                    <option value="Class of 2028">Class of 2028</option>
                    <option value="Class of 2029">Class of 2029</option>
                    <option value="Postgraduate">Postgraduate</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">LinkedIn or Portfolio URL</label>
                <input
                  type="url"
                  placeholder="https://linkedin.com/in/..."
                  value={formData.linkedin}
                  onChange={(e) => setFormData({ ...formData, linkedin: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">
                  Why KCF? Briefly state what drives your curiosity (1-2 sentences)
                </label>
                <textarea
                  rows="2"
                  required
                  placeholder="Tell us what problem you want to solve..."
                  value={formData.motivation}
                  onChange={(e) => setFormData({ ...formData, motivation: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 resize-none"
                />
              </div>

            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-800">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-lg bg-zinc-900 text-zinc-300 hover:bg-zinc-800 text-sm font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-7 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-bold flex items-center gap-2 shadow-lg shadow-red-600/30 transition-all cursor-pointer"
              >
                <span>Submit Application</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

          </form>
        ) : (
          /* Confirmation State */
          <div className="text-center py-10 space-y-5 relative z-10">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/60 flex items-center justify-center mx-auto text-emerald-400">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-mono uppercase tracking-widest text-emerald-400 font-bold">
                APPLICATION RECEIVED
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                Welcome to the Pipeline, {formData.fullName || 'Candidate'}!
              </h3>
              <p className="text-zinc-400 max-w-md mx-auto text-sm leading-relaxed">
                Your application for the <span className="text-red-400 font-semibold">{tracks.find(t => t.id === selectedTrack)?.title}</span> track has been successfully registered. Our recruitment leads will review your profile and contact you regarding the case interview schedule.
              </p>
            </div>

            <div className="pt-4">
              <button
                onClick={handleReset}
                className="px-6 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-white font-medium text-sm hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Done & Return to Homepage
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
