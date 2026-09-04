import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Mail } from 'lucide-react';

export default function Footer({ onSelectPage, onOpenJoin, onOpenContact }) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      setTimeout(() => setSubscribed(false), 5000);
      setEmail('');
    }
  };

  return (
    <footer data-component="site-footer" className="bg-[#050507] border-t border-zinc-800 text-zinc-400 text-sm">
      
      {/* Top Footer with links and newsletter */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          
          {/* Brand Col */}
          <div data-part="brand" className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <img src="/kcf-logo.png" alt="KCF Logo" className="w-8 h-8 object-contain" />
              <div className="flex flex-col">
                <span className="text-xl font-extrabold text-white tracking-wider leading-none">KCF</span>
                <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-mono mt-0.5">KATALYST CONSULTING FORUM</span>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-sm leading-relaxed">
              Katalyst Consulting Forum is a premier student-led strategy collective dedicated to analytical problem solving, corporate consulting advisory, and competitive case excellence.
            </p>
            
            {/* Social Icons & Email */}
            <div className="flex items-center gap-3 pt-2">
              <a 
                href="https://www.linkedin.com/company/kcf-kiit/posts/?feedView=all" 
                target="_blank" 
                rel="noreferrer"
                aria-label="LinkedIn @kcf-kiit"
                title="LinkedIn @kcf-kiit"
                className="w-9 h-9 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:border-red-500/50 hover:bg-zinc-800 transition-all cursor-pointer"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.64 1.64 0 1 0 0-3.28 1.64 1.64 0 0 0 0 3.28m1.37 9.74V9.93H5.09v8.57h2.74z"/>
                </svg>
              </a>
              
              <a 
                href="https://www.instagram.com/kcf_kiit?igsi=MTU2cDVheHl3dTNiMg==" 
                target="_blank" 
                rel="noreferrer"
                aria-label="Instagram @kcf_kiit"
                title="Instagram @kcf_kiit"
                className="w-9 h-9 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:border-red-500/50 hover:bg-zinc-800 transition-all cursor-pointer"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/>
                </svg>
              </a>

              <a 
                href="mailto:kcf.consultations@gmail.com" 
                aria-label="Email KCF"
                title="Email: kcf.consultations@gmail.com"
                className="w-9 h-9 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:border-red-500/50 hover:bg-zinc-800 transition-all cursor-pointer"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Links: Navigation Pages */}
          <nav aria-labelledby="footer-navigation-title" data-part="page-navigation">
            <h2 id="footer-navigation-title" className="text-xs font-mono uppercase tracking-widest text-white font-bold mb-4">
              Explore Pages
            </h2>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <button 
                  onClick={() => onSelectPage && onSelectPage('home')}
                  className="hover:text-red-400 transition-colors cursor-pointer text-left"
                >
                  Home / Overview
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onSelectPage && onSelectPage('cases')}
                  className="hover:text-red-400 transition-colors cursor-pointer text-left"
                >
                  Cases & Simulator
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onSelectPage && onSelectPage('members')}
                  className="hover:text-red-400 transition-colors cursor-pointer text-left"
                >
                  Members & Leadership
                </button>
              </li>
              <li>
                <button 
                  onClick={onOpenJoin}
                  className="hover:text-red-400 transition-colors cursor-pointer text-left"
                >
                  Join The Event
                </button>
              </li>
            </ul>
          </nav>

          {/* Contact & Inquiries */}
          <section aria-labelledby="footer-contact-title" data-part="contact">
            <h2 id="footer-contact-title" className="text-xs font-mono uppercase tracking-widest text-white font-bold mb-4">
              Direct Contact
            </h2>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <a 
                  href="mailto:kcf.consultations@gmail.com" 
                  className="text-zinc-300 hover:text-red-400 transition-colors break-all font-mono text-xs"
                >
                  kcf.consultations@gmail.com
                </a>
              </li>
              <li>
                <button 
                  onClick={onOpenContact} 
                  className="text-zinc-400 hover:text-white transition-colors cursor-pointer text-left"
                >
                  Project Advisory Inquiries
                </button>
              </li>
              <li>
                <button 
                  onClick={onOpenJoin} 
                  className="text-zinc-400 hover:text-white transition-colors cursor-pointer text-left"
                >
                  Event Registration
                </button>
              </li>
            </ul>
          </section>

          {/* Newsletter */}
          <section aria-labelledby="newsletter-title" data-part="newsletter">
            <h2 id="newsletter-title" className="text-xs font-mono uppercase tracking-widest text-white font-bold mb-4">
              Case Digests
            </h2>
            <p className="text-xs text-zinc-400 mb-3">
              Receive monthly consulting frameworks, case briefs, and strategy dispatches.
            </p>
            <form aria-labelledby="newsletter-title" onSubmit={handleSubscribe} className="space-y-2">
              <div className="relative">
                <label htmlFor="newsletter-email" className="sr-only">Email address for case digests</label>
                <input
                  id="newsletter-email"
                  name="email"
                  autoComplete="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>
              <button
                type="submit"
                className="w-full px-3 py-2 rounded-lg bg-zinc-800 hover:bg-red-600 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Subscribe</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              {subscribed && (
                <div role="status" className="flex items-center gap-1.5 text-xs text-emerald-400 pt-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Subscribed! Check your inbox.</span>
                </div>
              )}
            </form>
          </section>

        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-zinc-900 bg-[#040406]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-zinc-400">
          <div>
            Katalyst Consulting Forum — Ideas into action.
          </div>
          <div>
            Official: <a href="mailto:kcf.consultations@gmail.com" className="text-zinc-300 hover:text-red-400">kcf.consultations@gmail.com</a>
          </div>
        </div>
      </div>

    </footer>
  );
}
