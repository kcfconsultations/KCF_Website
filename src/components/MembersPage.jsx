import React, { useState } from 'react';
import { Users, Award, Mail, ArrowUpRight, Sparkles, Building2, GraduationCap, CheckCircle2, ChevronRight, Search } from 'lucide-react';

const leadership = [
  {
    name: 'Aarav Sharma',
    role: 'President & Founder',
    domain: 'Executive Board',
    year: 'Class of 2026',
    bio: 'Directs strategic vision, external advisory partnerships, and executive recruitment across consulting practices.',
    specialization: ['M&A Strategy', 'Corporate Restructuring', 'Fintech'],
    linkedin: 'https://www.linkedin.com/company/kcf-kiit/posts/?feedView=all',
    email: 'kcf.consultations@gmail.com',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400'
  },
  {
    name: 'Diya Mukherjee',
    role: 'Vice President & Head of Consulting',
    domain: 'Consulting Advisory',
    year: 'Class of 2026',
    bio: 'Leads pro-bono client project teams, case delivery standards, and problem-solving sprint frameworks.',
    specialization: ['GTM Strategy', 'Unit Economics', 'Consumer Tech'],
    linkedin: 'https://www.linkedin.com/company/kcf-kiit/posts/?feedView=all',
    email: 'kcf.consultations@gmail.com',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=400'
  },
  {
    name: 'Rohan Verma',
    role: 'Head of Financial Markets & Quantitative Research',
    domain: 'Quant & Finance',
    year: 'Class of 2026',
    bio: 'Oversees 50-stock market tracking, valuation modeling, DCF frameworks, and macroeconomic research.',
    specialization: ['Equities Research', 'Financial Modeling', 'Derivatives'],
    linkedin: 'https://www.linkedin.com/company/kcf-kiit/posts/?feedView=all',
    email: 'kcf.consultations@gmail.com',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400'
  },
  {
    name: 'Ananya Patel',
    role: 'Head of Case Competitions & War Rooms',
    domain: 'Case Competitions',
    year: 'Class of 2027',
    bio: 'Trains KCF teams for national & global business hackathons, podium case challenges, and speed drills.',
    specialization: ['Rapid MECE Frameworks', 'Slide Architecture', 'Storytelling'],
    linkedin: 'https://www.linkedin.com/company/kcf-kiit/posts/?feedView=all',
    email: 'kcf.consultations@gmail.com',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=400'
  }
];

const consultants = [
  {
    name: 'Vikramaditya Roy',
    role: 'Senior Strategy Consultant',
    domain: 'CleanTech & Energy',
    track: 'Consulting',
    project: 'CleanTech BESS Storage Strategy',
    linkedin: 'https://www.linkedin.com/company/kcf-kiit/posts/?feedView=all'
  },
  {
    name: 'Sneha Sengupta',
    role: 'Senior Business Analyst',
    domain: 'Enterprise SaaS',
    track: 'Analytics',
    project: 'SaaS Tier Restructuring (+38% NRR)',
    linkedin: 'https://www.linkedin.com/company/kcf-kiit/posts/?feedView=all'
  },
  {
    name: 'Karan Malhotra',
    role: 'Consultant & Case Lead',
    domain: 'Operations & Supply Chain',
    track: 'Consulting',
    project: 'Urban Logistics Network Rebalancing',
    linkedin: 'https://www.linkedin.com/company/kcf-kiit/posts/?feedView=all'
  },
  {
    name: 'Pooja Nair',
    role: 'Financial Analyst',
    domain: 'Private Equity & Valuation',
    track: 'Finance',
    project: 'Mid-Market LBO & Synergies Model',
    linkedin: 'https://www.linkedin.com/company/kcf-kiit/posts/?feedView=all'
  },
  {
    name: 'Aditya Das',
    role: 'Associate Consultant',
    domain: 'Public Sector & EdTech',
    track: 'Impact',
    project: 'National Digital Skilling Blueprint',
    linkedin: 'https://www.linkedin.com/company/kcf-kiit/posts/?feedView=all'
  },
  {
    name: 'Meera Kapoor',
    role: 'Strategy Associate',
    domain: 'Healthcare & Pharma',
    track: 'Consulting',
    project: 'Clinical Pipeline GTM Advisory',
    linkedin: 'https://www.linkedin.com/company/kcf-kiit/posts/?feedView=all'
  }
];

const alumniPlacements = [
  { company: 'McKinsey & Company', role: 'Business Analyst', year: "'24" },
  { company: 'Boston Consulting Group', role: 'Associate', year: "'24" },
  { company: 'Bain & Company', role: 'Associate Consultant', year: "'25" },
  { company: 'Goldman Sachs', role: 'Investment Banking Analyst', year: "'24" },
  { company: 'Dalberg Advisors', role: 'Consultant', year: "'25" },
  { company: 'Oliver Wyman', role: 'Strategy Analyst', year: "'25" }
];

export default function MembersPage({ onOpenJoin, onOpenContact }) {
  const [filterDomain, setFilterDomain] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const domains = ['All', 'Consulting', 'Finance', 'Analytics', 'Impact'];

  const filteredConsultants = consultants.filter((c) => {
    const matchesDomain = filterDomain === 'All' || c.track === filterDomain;
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.domain.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.role.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDomain && matchesSearch;
  });

  return (
    <div className="min-h-screen pt-28 pb-24 text-zinc-100 relative">
      
      {/* Ambient background glow */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-red-600/10 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="absolute inset-0 bg-grid-pattern opacity-25 pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Page Hero Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-red-950/60 border border-red-800/60 text-xs font-mono text-red-400">
            <Users className="w-3.5 h-3.5" />
            <span>KCF TALENT & LEADERSHIP</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight">
            The Minds Behind <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-400">
              Katalyst Consulting
            </span>
          </h1>

          <p className="text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Our members combine deep analytical rigor, strategic insight, and high execution velocity across corporate advisory, finance, and competitive consulting.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              onClick={onOpenJoin}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-sm shadow-xl shadow-red-600/30 transition-all cursor-pointer"
            >
              <span>Join The Event / Recruitment</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
            <a
              href="mailto:kcf.consultations@gmail.com"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white text-sm font-mono transition-all"
            >
              <Mail className="w-4 h-4 text-red-500" />
              <span>kcf.consultations@gmail.com</span>
            </a>
          </div>
        </div>

        {/* 1. Executive Board & Leadership Section */}
        <div className="mb-20">
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4 mb-8">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-red-500 font-bold block">
                01. GOVERNANCE
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                Executive Board
              </h2>
            </div>
            <span className="text-xs font-mono text-zinc-500">2026 COHORT</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {leadership.map((leader, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-[#0d0d12] border border-zinc-800/80 p-6 flex flex-col justify-between hover:border-red-500/50 hover:shadow-2xl hover:shadow-red-950/20 transition-all duration-300 group"
              >
                <div>
                  {/* Top Badge & Social */}
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-red-400 bg-red-950/40 border border-red-900/50 px-2 py-0.5 rounded">
                      {leader.domain}
                    </span>
                    <a
                      href={leader.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="text-zinc-500 hover:text-white transition-colors"
                      title="LinkedIn Profile"
                    >
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.64 1.64 0 1 0 0-3.28 1.64 1.64 0 0 0 0 3.28m1.37 9.74V9.93H5.09v8.57h2.74z"/>
                      </svg>
                    </a>
                  </div>

                  {/* Profile Info */}
                  <h3 className="text-lg font-bold text-white group-hover:text-red-400 transition-colors">
                    {leader.name}
                  </h3>
                  <p className="text-xs font-mono text-zinc-400 mb-3">
                    {leader.role}
                  </p>

                  <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                    {leader.bio}
                  </p>

                  {/* Specializations */}
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {leader.specialization.map((spec, sIdx) => (
                      <span key={sIdx} className="text-[10px] font-mono text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Email Footer */}
                <div className="pt-3 border-t border-zinc-800/60 flex items-center justify-between text-[11px] font-mono text-zinc-500">
                  <span>{leader.year}</span>
                  <a href={`mailto:${leader.email}`} className="text-zinc-400 hover:text-red-400 transition-colors flex items-center gap-1">
                    <Mail className="w-3 h-3" />
                    <span>Contact</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Consultant Directory & Project Leads */}
        <div className="mb-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800/80 pb-4 mb-8">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-red-500 font-bold block">
                02. DIRECTORY
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                Consultants & Project Leads
              </h2>
            </div>

            {/* Filter Tabs & Search */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search members..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500 w-40 sm:w-48"
                />
              </div>

              <div className="flex gap-1 bg-zinc-900/80 p-1 rounded-lg border border-zinc-800">
                {domains.map((d) => (
                  <button
                    key={d}
                    onClick={() => setFilterDomain(d)}
                    className={`px-3 py-1 rounded text-xs font-mono transition-all cursor-pointer ${
                      filterDomain === d
                        ? 'bg-red-600 text-white font-bold'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredConsultants.map((consultant, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-[#0c0c11] border border-zinc-800/80 p-5 hover:border-zinc-700 transition-all group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                      {consultant.domain}
                    </span>
                    <a href={consultant.linkedin} target="_blank" rel="noreferrer" className="text-zinc-500 hover:text-white" title="LinkedIn Profile">
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.64 1.64 0 1 0 0-3.28 1.64 1.64 0 0 0 0 3.28m1.37 9.74V9.93H5.09v8.57h2.74z"/>
                      </svg>
                    </a>
                  </div>

                  <h4 className="text-base font-bold text-white group-hover:text-red-400 transition-colors">
                    {consultant.name}
                  </h4>
                  <p className="text-xs text-zinc-400 mb-3">
                    {consultant.role}
                  </p>

                  <div className="p-2.5 rounded-lg bg-zinc-950 border border-zinc-800/80 text-[11px] text-zinc-300 mb-2">
                    <span className="text-[9px] font-mono uppercase text-red-400 block mb-0.5">KEY ENGAGEMENT:</span>
                    {consultant.project}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-[10px] font-mono text-zinc-500">
                  <span>KCF ACTIVE MEMBER</span>
                  <span className="text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Verified
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Alumni Placements & Destinations */}
        <div className="rounded-2xl bg-[#0d0d12] border border-zinc-800 p-8 lg:p-10 mb-16">
          <div className="max-w-3xl mb-8">
            <span className="text-xs font-mono uppercase tracking-widest text-red-500 font-bold block mb-1">
              03. ALUMNI TRACK RECORD
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
              Where KCF Minds Go Next
            </h3>
            <p className="text-zinc-400 text-sm mt-2">
              KCF alumni consistently place at top-tier global strategy consultancies, bulge bracket investment banks, and venture funds.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {alumniPlacements.map((item, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-zinc-950/80 border border-zinc-800/80 flex flex-col justify-between hover:border-red-500/40 transition-colors">
                <div>
                  <Building2 className="w-5 h-5 text-red-500 mb-2" />
                  <h4 className="text-sm font-bold text-white leading-tight">
                    {item.company}
                  </h4>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    {item.role}
                  </p>
                </div>
                <span className="text-[10px] font-mono text-zinc-500 mt-3 block">
                  Cohort {item.year}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 4. Join KCF Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-red-950/40 via-zinc-900/80 to-zinc-950 border border-red-900/40 p-8 sm:p-12 text-center relative overflow-hidden">
          <div className="max-w-2xl mx-auto space-y-4">
            <Sparkles className="w-8 h-8 text-red-500 mx-auto" />
            <h3 className="text-2xl sm:text-4xl font-extrabold text-white">
              Want to Join the KCF Cohort?
            </h3>
            <p className="text-sm sm:text-base text-zinc-300">
              Applications for our upcoming consulting cohort and case teams are now open. Work on live strategy mandates and train with the best.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
              <button
                onClick={onOpenJoin}
                className="px-8 py-3.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-sm shadow-xl shadow-red-600/30 transition-all cursor-pointer"
              >
                Join The Event / Apply Now
              </button>
              <button
                onClick={onOpenContact}
                className="px-6 py-3.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 text-sm font-medium transition-colors cursor-pointer"
              >
                Partner as Advisor
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
