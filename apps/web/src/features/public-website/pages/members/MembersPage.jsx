import React, { useMemo } from 'react';
import {
  Shield,
  Terminal,
  TrendingUp,
  Megaphone,
  Network,
  Quote,
} from 'lucide-react';
import { useScrollReveal } from '../../hooks/useScrollReveal.js';
import { useContent, useEntries } from '../../content/ContentProvider.jsx';
import FicShowcase from './FicShowcase.jsx';
import MemberCard from './MemberCard.jsx';

function isFicMember(member) {
  return (
    member.memberType === 'fic' ||
    member.memberType === 'mentor' ||
    member.slug === 'debasis-das' ||
    member.slug === 'faculty-in-charge'
  );
}

function getLeaderRank(member) {
  const role = String(member.role || '').toLowerCase();
  if (role === 'president' || (role.includes('president') && !role.includes('vice'))) return 0;
  if (role.includes('vice president') || role === 'vp') return 1;
  return 2;
}

function getTeamMemberRank(member) {
  if (member.memberType === 'senior-executive') return 1;
  if (member.memberType === 'executive') return 2;
  const role = String(member.role || '').toLowerCase();
  if (role.includes('senior')) return 1;
  return 3;
}

function getDomainIcon(slug = '') {
  const key = slug.toLowerCase();
  if (key.includes('web-arch') || key.includes('arch') || key.includes('tech')) {
    return <Terminal className="w-6 h-6 text-red-500 shrink-0" />;
  }
  if (key.includes('finance') || key.includes('venture')) {
    return <TrendingUp className="w-6 h-6 text-amber-400 shrink-0" />;
  }
  if (key.includes('marketing') || key.includes('growth') || key.includes('relations')) {
    return <Megaphone className="w-6 h-6 text-red-500 shrink-0" />;
  }
  return <Network className="w-6 h-6 text-amber-400 shrink-0" />;
}

const HEADING_WORDS = [
  {
    text: 'Meet',
    isAccent: false,
    letters: [
      { char: 'M', shade: '#e63946', finalColor: '#ffffff' },
      { char: 'e', shade: '#ef4444', finalColor: '#ffffff' },
      { char: 'e', shade: '#f43f5e', finalColor: '#ffffff' },
      { char: 't', shade: '#e11d48', finalColor: '#ffffff' },
    ],
  },
  {
    text: 'Our',
    isAccent: false,
    letters: [
      { char: 'O', shade: '#f87171', finalColor: '#ffffff' },
      { char: 'u', shade: '#dc2626', finalColor: '#ffffff' },
      { char: 'r', shade: '#ef4444', finalColor: '#ffffff' },
    ],
  },
  {
    text: 'Team.',
    isAccent: true,
    letters: [
      { char: 'T', shade: '#e11d48', finalColor: '#ef4444' },
      { char: 'e', shade: '#f43f5e', finalColor: '#f43f5e' },
      { char: 'a', shade: '#ef4444', finalColor: '#f87171' },
      { char: 'm', shade: '#f87171', finalColor: '#fb7185' },
      { char: '.', shade: '#fb7185', finalColor: '#f59e0b' },
    ],
  },
];

function PracticeWingSection({ team, teamIdx }) {
  const [headerRef, headerInView] = useScrollReveal({ threshold: 0.1 });
  const [gridRef, gridInView] = useScrollReveal({ threshold: 0.08 });

  const isCrimsonAccent = teamIdx % 2 === 1;
  const gridColsClass =
    team.members.length === 3
      ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto gap-6'
      : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6';

  return (
    <div
      data-component="team-section"
      className="space-y-10"
    >
      {/* Domain Header: Title + Icon + Underline with Scroll-Reveal */}
      <div
        ref={headerRef}
        className={`text-center max-w-2xl mx-auto space-y-2.5 scroll-reveal ${
          headerInView ? 'is-revealed' : ''
        }`}
      >
        <h3 className="font-['Syne',sans-serif] font-extrabold text-2xl sm:text-3xl text-white flex items-center justify-center gap-2.5 tracking-tight">
          {getDomainIcon(team.slug)}
          <span>{team.name}</span>
        </h3>
        <div
          className={`w-16 h-0.5 mx-auto rounded-full ${
            isCrimsonAccent ? 'bg-red-600/60' : 'bg-amber-400/50'
          }`}
        />
      </div>

      {/* Domain Members Grid with Staggered Scroll Animations */}
      {team.members.length > 0 ? (
        <div ref={gridRef} className={gridColsClass}>
          {team.members.map((m, mIdx) => (
            <div
              key={m.slug}
              className={`scroll-reveal-scale stagger-${mIdx + 1} ${
                gridInView ? 'is-revealed' : ''
              }`}
            >
              <MemberCard
                member={m}
                variant={mIdx === 0 ? 'leader' : 'standard'}
                index={mIdx}
              />
            </div>
          ))}
        </div>
      ) : (
        <p className="text-center text-sm font-mono text-zinc-500 py-4">
          No members assigned to this practice wing yet.
        </p>
      )}
    </div>
  );
}

function ExecutiveBoardSection({ leaders }) {
  const [boardHeaderRef, boardHeaderInView] = useScrollReveal({ threshold: 0.1 });
  const [boardGridRef, boardGridInView] = useScrollReveal({ threshold: 0.08 });

  return (
    <section
      id="leadership-suite"
      aria-labelledby="leadership-heading"
      className="space-y-10 pt-4"
    >
      <div
        ref={boardHeaderRef}
        className={`text-center max-w-2xl mx-auto space-y-3 scroll-reveal ${
          boardHeaderInView ? 'is-revealed' : ''
        }`}
      >
        <div className="inline-flex items-center gap-2 text-red-500 font-mono text-xs uppercase tracking-[0.2em]">
          <Shield className="w-4 h-4" />
          <span>Governance</span>
        </div>
        <h2
          id="leadership-heading"
          className="section-title text-3xl sm:text-4xl"
        >
          The Executive <span className="section-title-accent">Board.</span>
        </h2>
        <div className="w-16 h-0.5 bg-red-600 mx-auto rounded-full" />
      </div>

      <div
        ref={boardGridRef}
        className={
          leaders.length <= 2
            ? 'grid grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto gap-6'
            : leaders.length === 3
              ? 'grid grid-cols-1 sm:grid-cols-3 max-w-5xl mx-auto gap-6'
              : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6'
        }
      >
        {leaders.map((leader, idx) => (
          <div
            key={leader.slug}
            className={`scroll-reveal-scale stagger-${idx + 1} ${
              boardGridInView ? 'is-revealed' : ''
            }`}
          >
            <MemberCard
              member={leader}
              variant="leader"
              index={idx}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

export default function MembersPage() {
  const content = useContent('member-page');
  const members = useEntries('member');
  const teams = useEntries('team');

  // 1. FIC Member (Faculty in Charge)
  const ficMember = useMemo(() => members.find(isFicMember) || null, [members]);

  // 2. Executive Board: All leadership members
  const executiveLeaders = useMemo(() => {
    return members
      .filter((m) => m.memberType === 'leadership' && !isFicMember(m))
      .sort(
        (a, b) =>
          getLeaderRank(a) - getLeaderRank(b) ||
          (a.order ?? 0) - (b.order ?? 0) ||
          String(a.name || '').localeCompare(String(b.name || '')),
      );
  }, [members]);

  // 3. Domain Practice Wings (Web Architecture, Venture Finance, Growth Marketing)
  const practiceTeams = useMemo(() => {
    const nonMetaTeams = teams.filter(
      (t) => t.slug !== 'executive-board' && t.slug !== 'faculty-advisory',
    );
    return nonMetaTeams.map((t) => {
      const teamMembers = members
        .filter(
          (m) =>
            m.teamSlugs?.includes(t.slug) &&
            m.memberType !== 'leadership' &&
            m.memberType !== 'alumni' &&
            !isFicMember(m),
        )
        .sort(
          (a, b) =>
            getTeamMemberRank(a) - getTeamMemberRank(b) ||
            (a.order ?? 0) - (b.order ?? 0) ||
            String(a.name || '').localeCompare(String(b.name || '')),
        );
      return {
        ...t,
        members: teamMembers,
      };
    });
  }, [teams, members]);

  return (
    <div
      data-page="members"
      data-component="members-page"
      className="min-h-screen bg-[#070709] text-zinc-100 relative overflow-hidden"
    >
      {/* Static Atmospheric Background (Simple, Static, Clean) */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[720px] h-[360px] bg-red-600/[0.07] blur-[140px] rounded-full" />
        <div className="absolute top-[35%] -right-32 w-[450px] h-[450px] bg-amber-500/[0.04] blur-[130px] rounded-full" />
        <div className="absolute bottom-1/4 -left-32 w-[450px] h-[450px] bg-red-600/[0.05] blur-[140px] rounded-full" />
        <div className="absolute inset-0 bg-grid-pattern opacity-20" />
      </div>

      {/* Accessibility Metadata */}
      <div className="sr-only">
        <span>{content.title || 'Members'}</span>
        <p>{content.description}</p>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-24 space-y-16 lg:space-y-20">
        {/* ===================================================================
            WINDOW 1: FIRST PAGE (HEADING + QUOTE + FIC SHOWCASE)
            Fits together seamlessly on the first screen with cool initial animation
            =================================================================== */}
        <section
          aria-labelledby="members-title"
          className="min-h-[calc(100svh-7rem)] flex flex-col justify-center py-2 lg:py-4 space-y-6 lg:space-y-8"
        >
          <div className="text-center relative">
            {/* Main Heading with Sequential Letter-by-Letter Red Loading Wave */}
            <h1
              id="members-title"
              aria-label="Meet Our Team."
              className="animate-members-heading font-['Syne',sans-serif] font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight leading-[1.08] mb-3 select-none inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1"
            >
              <span className="sr-only">Meet Our Team.</span>
              <span aria-hidden="true" className="contents">
                {(() => {
                  let runningIdx = 0;
                  return HEADING_WORDS.map((wordGroup, wIdx) => {
                    const lettersMarkup = wordGroup.letters.map((letter) => {
                      const idx = runningIdx++;
                      return (
                        <span
                          key={idx}
                          className={
                            wordGroup.isAccent
                              ? 'animate-letter-load-accent'
                              : 'animate-letter-load-base'
                          }
                          style={{
                            '--char-idx': idx,
                            '--char-shade': letter.shade,
                            '--char-final': letter.finalColor,
                          }}
                        >
                          {letter.char}
                        </span>
                      );
                    });

                    return (
                      <span key={wIdx} className="inline-block whitespace-nowrap">
                        {lettersMarkup}
                      </span>
                    );
                  });
                })()}
              </span>
            </h1>

            {/* Expanding Crimson Accent Underline */}
            <div className="animate-underline-expand w-20 h-1 bg-red-600 mx-auto rounded-full shadow-[0_0_16px_rgba(220,38,38,0.6)] mb-3.5" />

            {/* Institutional Quote with Fade-In Entrance */}
            <blockquote className="animate-quote-intro max-w-2xl mx-auto">
              <p className="text-zinc-300 font-sans italic text-sm sm:text-base leading-relaxed">
                &ldquo;Excellence is never an accident; it is the compound result of disciplined minds solving consequential problems together.&rdquo;
              </p>
              <footer className="mt-2 flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-amber-400/90">
                <Quote className="w-3 h-3 text-red-500" />
                <span>KCF Consulting Ethos</span>
              </footer>
            </blockquote>
          </div>

          {/* FIC Component with Smooth Initial Entrance */}
          {ficMember && (
            <div className="animate-fic-intro">
              <FicShowcase member={ficMember} />
            </div>
          )}
        </section>

        {/* ===================================================================
            SECTION 2: THE EXECUTIVE BOARD (SEPARATE TEAM)
            Animates smoothly on scroll
            =================================================================== */}
        {executiveLeaders.length > 0 && (
          <ExecutiveBoardSection leaders={executiveLeaders} />
        )}

        {/* ===================================================================
            SECTION 3: DOMAIN PRACTICE WINGS (HOME PAGE DOMAINS)
            Each wing animates as it scrolls into view
            =================================================================== */}
        <section
          id="domain-practices"
          aria-labelledby="practices-heading"
          className="space-y-20 pt-4"
        >
          <div className="sr-only">
            <h2 id="practices-heading">Domain Practice Wings</h2>
          </div>

          {practiceTeams.map((t, teamIdx) => (
            <PracticeWingSection key={t.slug} team={t} teamIdx={teamIdx} />
          ))}

          {/* Truthful Empty State */}
          {!members.length && (
            <p
              role="status"
              className="py-16 text-center font-mono text-sm text-zinc-400 rounded-2xl border border-zinc-800/80 bg-[#0d0d13]/70"
            >
              {content.emptyMessage}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
