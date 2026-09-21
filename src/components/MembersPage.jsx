import React, { useState } from 'react';
import { ArrowRight, Mail, Radio, Sparkles, Users } from 'lucide-react';

const modules = [
  {
    id: 'directory',
    label: 'Directory',
    title: 'Verified member profiles',
    detail: 'Leadership, project teams, alumni paths, and domain tags are being cleaned for public release.',
  },
  {
    id: 'network',
    label: 'Network',
    title: 'Alumni signal map',
    detail: 'A compact view of placements, mentors, and consulting pathways is being rebuilt.',
  },
  {
    id: 'work',
    label: 'Work',
    title: 'Project ownership trail',
    detail: 'Case work, research mandates, and initiative credits will return with stronger structure.',
  },
];

export default function MembersPage({ onOpenJoin, onOpenContact }) {
  const [activeModule, setActiveModule] = useState(modules[0]);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 50 });

  const handleMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setSpotlight({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    });
  };

  return (
    <div data-page="members" data-component="members-page" className="min-h-screen pt-28 pb-24 text-zinc-100 relative overflow-hidden">
      <div className="absolute top-16 left-1/2 -translate-x-1/2 w-[720px] h-[420px] bg-red-600/10 rounded-full blur-[150px] pointer-events-none -z-10" />
      <div className="absolute inset-0 bg-grid-pattern opacity-25 pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <section
          aria-labelledby="members-title"
          data-part="coming-soon"
          onMouseMove={handleMove}
          className="relative min-h-[72vh] rounded-3xl border border-zinc-800/90 bg-[#09090d]/90 overflow-hidden px-6 py-10 sm:p-12 lg:p-16"
        >
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              background: `radial-gradient(520px circle at ${spotlight.x}% ${spotlight.y}%, rgba(239, 68, 68, 0.16), transparent 65%)`,
            }}
          />
          <div className="absolute inset-0 bg-grid-pattern opacity-20 pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-7 space-y-8">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-red-950/50 border border-red-800/60 text-xs font-mono text-red-400">
                <Users className="w-3.5 h-3.5" />
                <span>MEMBERS SYSTEM UPDATE</span>
              </div>

              <div className="space-y-5">
                <h1 id="members-title" className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-white leading-[1.04]">
                  Members page
                  <span className="block text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-500">
                    coming soon.
                  </span>
                </h1>
                <p className="text-base sm:text-lg text-zinc-400 leading-relaxed max-w-2xl">
                  The public member directory is being rebuilt into a sharper, cleaner view of KCF leadership, project teams, alumni outcomes, and live ownership signals.
                </p>
              </div>

              <div role="group" aria-label="Member preview" data-part="module-selector" className="flex flex-wrap gap-3">
                {modules.map((module) => (
                  <button
                    key={module.id}
                    aria-pressed={activeModule.id === module.id}
                    aria-controls="member-module-detail"
                    onClick={() => setActiveModule(module)}
                    className={`px-4 py-2 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
                      activeModule.id === module.id
                        ? 'bg-red-600 text-white border-red-500 shadow-lg shadow-red-600/30'
                        : 'bg-zinc-950/80 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700'
                    }`}
                  >
                    {module.label}
                  </button>
                ))}
              </div>

              <div id="member-module-detail" data-part="module-detail" aria-live="polite" className="rounded-2xl bg-zinc-950/80 border border-zinc-800 p-5 sm:p-6 max-w-2xl">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-red-400 mb-2">
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  <span>{activeModule.title}</span>
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  {activeModule.detail}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  onClick={onOpenJoin}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-sm shadow-xl shadow-red-600/30 transition-all cursor-pointer"
                  style={{ display: "none" }}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Join The Event</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={onOpenContact}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white text-sm font-mono transition-all cursor-pointer"
                >
                  <Mail className="w-4 h-4 text-red-500" />
                  <span>Connect</span>
                </button>
              </div>
            </div>

            <div role="group" aria-label="Member network preview" data-part="network-visual" className="lg:col-span-5">
              <div className="relative aspect-square max-w-[440px] mx-auto rounded-3xl bg-[#0b0b10] border border-zinc-800 shadow-2xl overflow-hidden">
                <div className="absolute inset-8 rounded-full border border-red-500/30 animate-spin-slow" />
                <div className="absolute inset-16 rounded-full border border-dashed border-zinc-700 animate-spin-reverse-slow" />
                <div className="absolute inset-24 rounded-full border border-zinc-800 bg-zinc-950/70" />
                <div className="absolute left-1/2 top-1/2 w-2 h-2 rounded-full bg-red-500 shadow-[0_0_18px_rgba(239,68,68,0.9)]" />

                {modules.map((module, index) => {
                  const positions = [
                    'left-[18%] top-[30%]',
                    'right-[14%] top-[42%]',
                    'left-[34%] bottom-[18%]',
                  ];
                  return (
                    <button
                      key={module.id}
                      aria-pressed={activeModule.id === module.id}
                      aria-controls="member-module-detail"
                      onClick={() => setActiveModule(module)}
                      className={`absolute ${positions[index]} flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-mono transition-all cursor-pointer ${
                        activeModule.id === module.id
                          ? 'bg-red-600/20 border-red-500 text-white'
                          : 'bg-black/70 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                      <span>{module.label.toUpperCase()}</span>
                    </button>
                  );
                })}

                <div className="absolute inset-x-0 bottom-6 text-center">
                  <div className="inline-flex items-center gap-2 rounded-full bg-zinc-950/90 border border-zinc-800 px-3 py-1 text-[11px] font-mono text-zinc-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                    <span>DIRECTORY BUILD IN PROGRESS</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
