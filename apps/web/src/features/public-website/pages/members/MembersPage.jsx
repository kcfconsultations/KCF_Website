import React, { useMemo } from 'react';
import {
  Shield,
  Terminal,
  TrendingUp,
  Megaphone,
  Network,
  Quote,
  AlertCircle,
} from 'lucide-react';
import { useScrollReveal } from '../../hooks/useScrollReveal.js';
import {
  useContent,
  useContentStatus,
  useEntries,
} from '../../content/ContentProvider.jsx';
import FicShowcase from './FicShowcase.jsx';
import MemberCard from './MemberCard.jsx';
import TitleUnderline from '../../components/TitleUnderline.jsx';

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
  if (/vice[\s-]+president/.test(role) || role === 'vp') return 1;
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
    return <Terminal className="w-6 h-6 text-public-accent shrink-0" />;
  }
  if (key.includes('finance') || key.includes('venture')) {
    return <TrendingUp className="w-6 h-6 text-public-accent shrink-0" />;
  }
  if (key.includes('marketing') || key.includes('growth') || key.includes('relations')) {
    return <Megaphone className="w-6 h-6 text-public-accent shrink-0" />;
  }
  return <Network className="w-6 h-6 text-public-accent shrink-0" />;
}

function PracticeWingSection({ team }) {
  const [headerRef, headerInView] = useScrollReveal({ threshold: 0.1 });
  const [gridRef, gridInView] = useScrollReveal({ threshold: 0.08 });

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
        <h3 className="font-heading font-semibold text-2xl sm:text-3xl text-white flex items-center justify-center gap-2.5 tracking-tight">
          {getDomainIcon(team.slug)}
          <span>{team.name}</span>
        </h3>
        <TitleUnderline align="center" />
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
        <p className="text-center text-sm public-label text-zinc-500 py-4">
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
        <div className="inline-flex items-center gap-2 text-public-accent public-label text-xs font-bold uppercase tracking-wide">
          <Shield className="w-4 h-4" />
          <span>Governance</span>
        </div>
        <h2
          id="leadership-heading"
          className="section-title text-3xl sm:text-4xl"
        >
          The Executive <span className="section-title-accent">Board.</span>
        </h2>
        <TitleUnderline align="center" />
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

function FicSkeleton() {
  return (
    <div
      data-part="fic-skeleton"
      aria-hidden="true"
      className="space-y-4 md:min-h-[304px]"
    >
      <div className="space-y-2">
        <div className="h-3.5 w-40 rounded bg-zinc-800/80 animate-pulse motion-reduce:animate-none" />
        <div className="h-8 w-52 rounded-md bg-zinc-800/80 animate-pulse motion-reduce:animate-none" />
      </div>
      <div className="bg-[#0d0d13]/90 border border-zinc-800/80 rounded-xl p-6 lg:p-8 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.75)]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-3 flex justify-center md:justify-start">
            <div className="w-40 h-40 rounded-xl bg-zinc-800/70 border border-zinc-800 animate-pulse motion-reduce:animate-none shrink-0" />
          </div>
          <div className="md:col-span-9 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-2 flex flex-col items-center md:items-start">
                <div className="h-7 w-48 rounded bg-zinc-800/80 animate-pulse motion-reduce:animate-none" />
                <div className="h-4 w-36 rounded bg-zinc-800/60 animate-pulse motion-reduce:animate-none" />
              </div>
              <div className="flex justify-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-zinc-800/70 animate-pulse motion-reduce:animate-none" />
              </div>
            </div>
            <div className="rounded-lg bg-zinc-900/60 border border-zinc-800/60 p-4 space-y-2">
              <div className="h-3.5 w-full rounded bg-zinc-800/70 animate-pulse motion-reduce:animate-none" />
              <div className="h-3.5 w-4/5 rounded bg-zinc-800/60 animate-pulse motion-reduce:animate-none" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MembersGridSkeleton() {
  return (
    <section
      aria-hidden="true"
      data-part="members-grid-skeleton"
      className="space-y-10 pt-4"
    >
      <div className="flex flex-col items-center space-y-3">
        <div className="h-3.5 w-28 rounded bg-zinc-800/70 animate-pulse motion-reduce:animate-none" />
        <div className="h-9 w-64 rounded-md bg-zinc-800/80 animate-pulse motion-reduce:animate-none" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="rounded-xl aspect-[3/4] bg-[#0d0d13] border border-zinc-800/80 p-5 flex flex-col justify-end gap-2.5 animate-pulse motion-reduce:animate-none"
          >
            <div className="h-5 w-3/4 rounded bg-zinc-800/80" />
            <div className="h-3.5 w-1/2 rounded bg-zinc-800/60" />
          </div>
        ))}
      </div>
    </section>
  );
}

function MembersErrorCard() {
  return (
    <div
      role="status"
      data-part="members-error-card"
      className="bg-[#0d0d13]/90 border border-zinc-800/80 rounded-xl p-8 lg:p-10 md:h-[304px] min-h-[250px] flex flex-col items-center justify-center text-center shadow-[0_12px_32px_-8px_rgba(0,0,0,0.75)]"
    >
      <div className="w-11 h-11 rounded-full border border-red-500/30 bg-red-500/10 flex items-center justify-center mb-4">
        <AlertCircle className="w-5 h-5 text-public-accent" aria-hidden="true" />
      </div>
      <h2 className="font-heading text-xl sm:text-2xl font-semibold text-white tracking-tight">
        Unable to load team
      </h2>
      <p className="mt-2 text-sm text-zinc-400 max-w-md leading-relaxed">
        Member profiles are temporarily unavailable. Please check back shortly.
      </p>
    </div>
  );
}

export default function MembersPage() {
  const content = useContent('member-page');
  const status = useContentStatus();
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
          Number(a.order ?? 0) - Number(b.order ?? 0) ||
          String(a.name || '').localeCompare(String(b.name || '')),
      );
  }, [members]);

  // 3. Domain Practice Wings (Web Architecture, Venture Finance, Growth Marketing)
  const practiceTeams = useMemo(() => {
    const nonMetaTeams = teams
      .filter(
        (t) => t.slug !== 'executive-board' && t.slug !== 'faculty-advisory',
      )
      .sort(
        (a, b) =>
          Number(a.order ?? 0) - Number(b.order ?? 0) ||
          String(a.name || a.slug || '').localeCompare(String(b.name || b.slug || '')),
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
            Number(a.order ?? 0) - Number(b.order ?? 0) ||
            String(a.name || '').localeCompare(String(b.name || '')),
        );
      return {
        ...t,
        members: teamMembers,
      };
    });
  }, [teams, members]);

  const isLoading = !members.length && status === 'loading';
  const isError = !members.length && status === 'error';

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

      <div
        className={`relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 ${
          isError ? 'pb-4' : 'pb-24 space-y-16 lg:space-y-20'
        }`}
      >
        {/* ===================================================================
            WINDOW 1: FIRST PAGE (HEADING + QUOTE + FIC SHOWCASE)
            Fits together seamlessly on the first screen with cool initial animation
            =================================================================== */}
        <section
          aria-labelledby="members-title"
          aria-busy={isLoading ? 'true' : undefined}
          className="min-h-[calc(100svh-7rem)] flex flex-col justify-start md:justify-center py-2 lg:py-4 space-y-6 lg:space-y-8"
        >
          <div className="text-center relative">
            <h1 id="members-title" className="public-headline mb-5">
              Meet Our <span className="text-public-accent">Team</span>.
            </h1>

            {/* Institutional Quote with Fade-In Entrance */}
            <blockquote className="animate-quote-intro max-w-2xl mx-auto">
              <p className="text-zinc-300 font-sans italic text-sm sm:text-base leading-relaxed">
                &ldquo;Excellence is never an accident; it is the compound result of disciplined minds solving consequential problems together.&rdquo;
              </p>
              <footer className="mt-2 flex items-center justify-center gap-2 public-label text-[11px] font-bold uppercase tracking-wide text-public-accent">
                <Quote className="w-3 h-3 text-public-accent" />
                <span>KCF Consulting Ethos</span>
              </footer>
            </blockquote>
          </div>

          {isLoading ? (
            <FicSkeleton />
          ) : isError ? (
            <MembersErrorCard />
          ) : (
            ficMember && (
              <div className="animate-fic-intro">
                <FicShowcase member={ficMember} />
              </div>
            )
          )}
        </section>

        {isLoading && <MembersGridSkeleton />}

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
        {!isLoading && !isError && (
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
                className="py-16 text-center public-label text-sm text-zinc-400 rounded-2xl border border-zinc-800/80 bg-[#0d0d13]/70"
              >
                {content.emptyMessage}
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
