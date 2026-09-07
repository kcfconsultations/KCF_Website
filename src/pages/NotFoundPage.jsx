import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section data-page="not-found" aria-labelledby="not-found-title" className="min-h-[70vh] pt-36 pb-24 px-4 flex items-center justify-center">
      <div className="max-w-xl text-center">
        <p className="font-mono text-sm tracking-[0.3em] text-red-500 mb-4">404</p>
        <h1 id="not-found-title" className="text-4xl sm:text-5xl font-extrabold text-white mb-5">Page not found</h1>
        <p className="text-zinc-400 leading-relaxed mb-8">
          The page you requested does not exist or may have moved.
        </p>
        <Link to="/" className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-500 px-5 py-3 text-sm font-bold text-white transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Return home
        </Link>
      </div>
    </section>
  );
}
