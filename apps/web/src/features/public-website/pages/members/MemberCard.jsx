import React, { useId, useState } from 'react';
import { useMediaAlt } from '../../content/ContentProvider.jsx';

function GitHubIcon({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
    </svg>
  );
}

function InstagramIcon({ className = 'w-4 h-4' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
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

function getSocialLinks(member) {
  const links = member?.links || [];
  const findUrl = (pattern) => {
    const found = links.find(
      (l) =>
        l.label?.toLowerCase().includes(pattern) ||
        l.url?.toLowerCase().includes(pattern),
    );
    return found?.url?.trim() || null;
  };

  return {
    linkedin: findUrl('linkedin'),
    github: findUrl('github'),
    instagram: findUrl('instagram') || findUrl('insta'),
  };
}

export default function MemberCard({ member }) {
  const alt = useMediaAlt(member.photo);
  const [isRevealed, setIsRevealed] = useState(false);
  const detailsId = useId();

  const socialLinks = getSocialLinks(member);
  const hasAnyLink = Boolean(
    socialLinks.linkedin || socialLinks.github || socialLinks.instagram,
  );

  const handleKeyDown = (event) => {
    if (event.key === 'Escape' && isRevealed) {
      setIsRevealed(false);
    }
  };

  return (
    <article
      data-component="member-card"
      data-revealed={isRevealed ? 'true' : 'false'}
      className={`relative group overflow-hidden rounded-xl aspect-[3/4] bg-[#0d0d13] border shadow-[0_12px_32px_-8px_rgba(0,0,0,0.75)] transition-all duration-300 hover:border-red-500/55 hover:shadow-[0_16px_40px_-8px_rgba(220,38,38,0.22)] ${
        isRevealed
          ? 'border-red-500/55 shadow-[0_16px_40px_-8px_rgba(220,38,38,0.22)]'
          : 'border-zinc-800/80'
      }`}
    >
      <button
        type="button"
        aria-expanded={isRevealed}
        aria-controls={detailsId}
        aria-label={
          isRevealed
            ? `Hide details for ${member.name}`
            : `Show details for ${member.name}`
        }
        onClick={() => setIsRevealed((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className="absolute inset-0 z-10 w-full h-full cursor-pointer bg-transparent rounded-xl focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
      />

      {/* Full-Bleed Portrait or Standard Editorial Placeholder */}
      {member.photo ? (
        <img
          src={member.photo}
          alt={alt || member.name}
          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
            isRevealed ? 'scale-105' : ''
          }`}
          loading="lazy"
        />
      ) : (
        <div
          data-part="member-avatar-placeholder"
          className={`w-full h-full bg-gradient-to-b from-[#151621] via-[#0e0f17] to-[#08080c] flex flex-col items-center justify-center pb-14 transition-transform duration-500 group-hover:scale-105 relative ${
            isRevealed ? 'scale-105' : ''
          }`}
          aria-hidden="true"
        >
          {/* Ambient Studio Rim Glow */}
          <div
            className={`absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(239,68,68,0.12),transparent_62%)] group-hover:opacity-100 transition-opacity duration-500 ${
              isRevealed ? 'opacity-100' : 'opacity-80'
            }`}
          />
          <div className="absolute inset-0 bg-grid-pattern opacity-20" />

          {/* Editorial Monogram Crest */}
          <div
            className={`relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-br from-[#1d1e2b] to-[#0c0d14] border group-hover:border-red-500/50 flex flex-col items-center justify-center shadow-2xl transition-colors duration-300 ${
              isRevealed ? 'border-red-500/50' : 'border-zinc-700/60'
            }`}
          >
            <span className="font-heading text-2xl sm:text-3xl font-semibold tracking-wider text-zinc-100">
              {getInitials(member.name)}
            </span>
            <span className="text-[9px] public-label tracking-[0.24em] uppercase text-public-muted font-bold mt-1">
              KCF
            </span>
          </div>
        </div>
      )}

      {/* Gradient Overlay with Default Name & Hover/Click Reveal */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/50 to-transparent flex flex-col justify-end p-5">
        <h3 className="font-heading text-lg sm:text-xl font-bold text-white tracking-tight leading-snug">
          {member.name}
        </h3>

        {/* Reveal: Role and Dynamic Social Action Symbols */}
        <div
          id={detailsId}
          className={`group-hover:max-h-20 group-hover:opacity-100 group-hover:mt-2 focus-within:max-h-20 focus-within:opacity-100 focus-within:mt-2 transition-all duration-300 ease-in-out overflow-hidden flex items-center justify-between gap-2 ${
            isRevealed ? 'max-h-20 opacity-100 mt-2' : 'max-h-0 opacity-0'
          }`}
        >
          <div className="min-w-0">
            <span className="block text-xs sm:text-sm public-label font-semibold truncate text-public-secondary">
              {member.role}
            </span>
          </div>

          {/* Dynamic Social Symbols (Only rendered if URL exists, handles all cases dynamically) */}
          {hasAnyLink && (
            <div className="relative z-20 pointer-events-auto flex items-center gap-1.5 shrink-0">
              {socialLinks.linkedin && (
                <a
                  href={socialLinks.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  title="LinkedIn"
                  aria-label={`${member.name} LinkedIn`}
                  className="w-7 h-7 rounded bg-[#1e1f29]/90 backdrop-blur-sm border border-zinc-700/60 flex items-center justify-center text-zinc-300 hover:text-white hover:border-amber-400 transition-colors"
                >
                  <span className="font-bold text-[12px] font-sans">in</span>
                </a>
              )}
              {socialLinks.github && (
                <a
                  href={socialLinks.github}
                  target="_blank"
                  rel="noreferrer"
                  title="GitHub"
                  aria-label={`${member.name} GitHub`}
                  className="w-7 h-7 rounded bg-[#1e1f29]/90 backdrop-blur-sm border border-zinc-700/60 flex items-center justify-center text-zinc-300 hover:text-white hover:border-red-400 transition-colors"
                >
                  <GitHubIcon className="w-3.5 h-3.5" />
                </a>
              )}
              {socialLinks.instagram && (
                <a
                  href={socialLinks.instagram}
                  target="_blank"
                  rel="noreferrer"
                  title="Instagram"
                  aria-label={`${member.name} Instagram`}
                  className="w-7 h-7 rounded bg-[#1e1f29]/90 backdrop-blur-sm border border-zinc-700/60 flex items-center justify-center text-zinc-300 hover:text-white hover:border-pink-500 transition-colors"
                >
                  <InstagramIcon className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
