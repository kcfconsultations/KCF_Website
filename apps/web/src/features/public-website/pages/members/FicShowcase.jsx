import React from 'react';
import { Award } from 'lucide-react';
import { useMediaAlt } from '../../content/ContentProvider.jsx';

function LinkedInIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  );
}

function GitHubIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
    </svg>
  );
}

function getInitials(name = '') {
  const parts = name
    .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s+/i, '')
    .trim()
    .split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return (name.slice(0, 2) || 'KC').toUpperCase();
}

function getSocialUrl(member, platform) {
  const links = member?.links || [];
  const found = links.find(
    (l) =>
      l.label?.toLowerCase().includes(platform) ||
      l.url?.toLowerCase().includes(platform),
  );
  return found?.url?.trim() || null;
}

export default function FicShowcase({ member }) {
  const alt = useMediaAlt(member?.photo);

  if (!member) return null;

  const linkedinUrl = getSocialUrl(member, 'linkedin');
  const githubUrl = getSocialUrl(member, 'github');

  return (
    <section
      id="faculty-in-charge"
      data-component="fic-showcase"
      className="space-y-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[11px] font-mono font-bold text-amber-400 uppercase tracking-[0.2em] flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-400" />
            <span>Institutional Governance</span>
          </div>
          <h2 className="font-['Syne',sans-serif] text-2xl sm:text-3xl font-extrabold text-white mt-1 tracking-tight">
            Faculty in Charge
          </h2>
        </div>
      </div>

      {/* Streamlined Bento Card (Matches Stitch Screen Layout) */}
      <div className="bg-[#0d0d13]/90 border border-zinc-800/80 rounded-xl p-6 lg:p-8 relative overflow-hidden backdrop-blur-md hover:border-amber-500/45 transition-all duration-300 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.75)] group">
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-amber-500/5 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-red-600/5 rounded-full blur-[80px] pointer-events-none" />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center relative z-10">
          {/* Portrait Column */}
          <div className="md:col-span-3 flex justify-center md:justify-start">
            <div className="relative w-40 h-40 rounded-xl border-2 border-amber-500/40 overflow-hidden shadow-xl bg-[#13131b] shrink-0">
              {member.photo ? (
                <img
                  src={member.photo}
                  alt={alt || member.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
              ) : (
                <div
                  data-part="member-avatar-placeholder"
                  className="w-full h-full bg-gradient-to-br from-[#1b1318] via-[#111117] to-[#09090d] flex flex-col items-center justify-center text-zinc-200 relative"
                  aria-hidden="true"
                >
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(245,158,11,0.14),transparent_65%)]" />
                  <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-amber-400/90 font-bold mb-1 relative z-10">
                    PATRON
                  </span>
                  <span className="font-['Syne',sans-serif] text-4xl font-extrabold tracking-wider text-white relative z-10">
                    {getInitials(member.name)}
                  </span>
                  <span className="mt-1.5 px-2.5 py-0.5 rounded bg-red-500/15 border border-red-500/30 text-[9px] font-mono tracking-[0.2em] uppercase text-red-400 font-bold relative z-10">
                    FIC • KCF
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Details Column */}
          <div className="md:col-span-9 space-y-4 text-center md:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-['Syne',sans-serif] text-2xl sm:text-3xl text-white font-extrabold tracking-tight">
                  {member.name}
                </h3>
                <p className="font-mono text-xs sm:text-sm text-amber-400 font-semibold uppercase tracking-wider mt-1">
                  {member.role}
                  {member.joiningYear
                    ? ` · ${member.joiningYear}${member.leavingYear ? `-${member.leavingYear}` : ''}`
                    : ''}
                </p>
              </div>

              {(linkedinUrl || githubUrl) && (
                <div className="flex items-center justify-center md:justify-end gap-2">
                  {linkedinUrl && (
                    <a
                      href={linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      title="LinkedIn"
                      aria-label={`${member.name} LinkedIn`}
                      className="w-9 h-9 rounded-lg bg-[#181822]/90 backdrop-blur-sm border border-zinc-700/60 flex items-center justify-center text-zinc-400 hover:text-white hover:border-amber-400 transition-colors"
                    >
                      <LinkedInIcon className="w-4 h-4" />
                    </a>
                  )}
                  {githubUrl && (
                    <a
                      href={githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      title="GitHub"
                      aria-label={`${member.name} GitHub`}
                      className="w-9 h-9 rounded-lg bg-[#181822]/90 backdrop-blur-sm border border-zinc-700/60 flex items-center justify-center text-zinc-400 hover:text-white hover:border-amber-400 transition-colors"
                    >
                      <GitHubIcon className="w-4 h-4" />
                    </a>
                  )}
                </div>
              )}
            </div>

            <blockquote className="border-l-2 border-amber-500 bg-[#14141d]/70 px-5 py-3.5 rounded-r-lg text-zinc-300 italic text-sm sm:text-base leading-relaxed text-left">
              &ldquo;
              {member.biography ||
                'Fostering analytical rigor, institutional stewardship, and ethical corporate strategy in next-generation consultants.'}
              &rdquo;
            </blockquote>
          </div>
        </div>
      </div>
    </section>
  );
}
