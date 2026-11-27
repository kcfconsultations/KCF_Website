import React from 'react';
import { ArrowLeft, Mail, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ComingSoonPage() {
  return (
    <section
      data-page="coming-soon"
      aria-labelledby="coming-soon-title"
      className="min-h-[72vh] px-6 pb-24 pt-36 flex items-center justify-center"
    >
      <div className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-[#0c0c10] px-6 py-14 text-center shadow-2xl shadow-black/30 sm:px-14">
        <div
          className="absolute inset-x-20 top-0 h-px bg-gradient-to-r from-transparent via-red-500 to-transparent"
          aria-hidden="true"
        />
        <div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 text-public-accent">
          <Users className="h-8 w-8" aria-hidden="true" />
        </div>
        <p className="public-label mb-4 uppercase tracking-[0.25em] text-public-accent">
          Members directory
        </p>
        <h1
          id="coming-soon-title"
          className="public-headline text-4xl font-semibold tracking-tight text-white sm:text-6xl"
        >
          Coming soon.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-zinc-400 sm:text-lg">
          We&apos;re preparing the KCF community directory. Check back soon to
          meet the people behind our work.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-red-500"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back home
          </Link>
          <Link
            to="/connect"
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-5 py-3 text-sm font-bold text-zinc-200 transition-colors hover:border-zinc-500 hover:bg-white/5"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            Connect with KCF
          </Link>
        </div>
      </div>
    </section>
  );
}
