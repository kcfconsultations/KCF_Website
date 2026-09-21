import React from 'react';
import { X, CheckCircle2, ArrowRight, Sparkles } from 'lucide-react';
import ModalDialog from './ModalDialog';

export default function PillarDetailModal({ pillar, onClose, onApply }) {
  if (!pillar) return null;

  return (
    <ModalDialog isOpen={Boolean(pillar)} onClose={onClose} labelledBy="pillar-dialog-title" component="pillar-detail-dialog">
      <div 
        data-part="panel"
        className="relative w-full max-w-2xl bg-[#0e0e13] border border-zinc-700/80 rounded-2xl p-6 sm:p-8 shadow-2xl overflow-hidden"
      >
        {/* Glow accent */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-start justify-between border-b border-zinc-800 pb-5">
          <div className="flex items-center gap-3">
            <span className="text-2xl sm:text-3xl font-mono font-bold text-red-500">{pillar.id}</span>
            <div>
              <div className="text-xs uppercase font-mono tracking-widest text-zinc-400">Pillar Deep Dive</div>
              <h2 id="pillar-dialog-title" className="text-2xl sm:text-3xl font-extrabold text-white">{pillar.title}</h2>
            </div>
          </div>
          <button 
            aria-label="Close pillar details"
            onClick={onClose}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Description */}
        <div className="py-6 space-y-6">
          <p className="text-base sm:text-lg text-zinc-300 leading-relaxed font-normal">
            {pillar.longDescription || pillar.desc}
          </p>

          {/* Key Deliverables & Highlights */}
          <div className="space-y-3 bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-4 sm:p-5">
            <h3 className="text-xs font-mono uppercase tracking-wider text-red-400 font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>Core Modules & Capabilities</span>
            </h3>
            <ul data-part="highlights" className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {pillar.highlights?.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-zinc-200">
                  <CheckCircle2 className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Real World Impact Snippet */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-zinc-950/80 border border-zinc-800/80 text-xs sm:text-sm font-mono">
            <span className="text-zinc-400">TYPICAL TIMELINE / EFFORT:</span>
            <span className="text-red-400 font-bold">{pillar.timeline || '8-10 Weeks Hands-on Track'}</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-zinc-800">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-sm font-medium transition-colors"
          >
            Close
          </button>
          <button
            onClick={() => {
              onClose();
              onApply();
            }}
            className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-red-600/30 transition-all"
            style={{ display: "none" }}
          >
            <span>Join The Event</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </ModalDialog>
  );
}
