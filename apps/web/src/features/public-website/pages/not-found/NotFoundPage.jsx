import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSite } from '../../content/ContentProvider.jsx';

export default function NotFoundPage() {
  const site = useSite();

  return (
    <section
      data-page="not-found"
      aria-labelledby="not-found-title"
      className="min-h-[70vh] pt-36 pb-24 px-4 flex items-center justify-center"
    >
      <div className="max-w-xl text-center">
        <p className="public-label text-sm tracking-wide text-public-muted mb-4">
          404
        </p>
        <h1
          id="not-found-title"
          className="text-4xl sm:text-5xl font-semibold text-white mb-5"
        >
          {site.copy?.notFoundTitle || 'Page not found'}
        </h1>
        <p className="text-zinc-400 leading-relaxed mb-8">
          {site.copy?.notFoundDescription ||
            'The page you requested does not exist or may have moved.'}
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-500 px-5 py-3 text-sm font-bold text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {site.copy?.notFoundAction || 'Return home'}
        </Link>
      </div>
    </section>
  );
}
