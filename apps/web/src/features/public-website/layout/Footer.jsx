import React from 'react';
import { Link } from 'react-router-dom';
import { useSite, useEntries, EventAction } from '../content/ContentProvider.jsx';
import { EVENTS_PAGE_META } from '../config/site.js';
import { socialLinks } from '../lib/social-links.js';

export default function Footer() {
  const site = useSite();
  const pages = useEntries('page');
  const enabledPages = pages.filter((p) => p.enabled);
  const explorePages = enabledPages.some((p) => p.path === EVENTS_PAGE_META.path)
    ? enabledPages
    : [
        ...enabledPages.slice(0, Math.min(1, enabledPages.length)),
        { ...EVENTS_PAGE_META, enabled: true },
        ...enabledPages.slice(Math.min(1, enabledPages.length)),
      ];

  const contactValue = (contact) => {
    if (!contact.url) {
      return <span>{contact.text}</span>;
    }
    if (contact.url.startsWith('/')) {
      return <Link to={contact.url}>{contact.text}</Link>;
    }
    return (
      <a href={contact.url} target="_blank" rel="noreferrer">
        {contact.text}
      </a>
    );
  };

  return (
    <footer
      data-component="site-footer"
      className="bg-[#050507] border-t border-zinc-800 text-zinc-400 text-sm"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Brand Column */}
          <div data-part="brand" className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={site.logoUrl}
                alt="Katalyst Consulting Forum"
                className="w-8 h-8 object-contain"
              />
              <span className="text-xl font-semibold text-white">
                KCF
              </span>
            </div>
            <p className="leading-relaxed">
              Katalyst Consulting Forum is a premier student-led strategy collective dedicated to analytical problem solving, corporate consulting advisory, and competitive case excellence.
            </p>
            <div className="flex gap-4">
              {socialLinks(site).map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-red-400 transition-colors"
                >
                  {link.name}
                </a>
              ))}
            </div>
          </div>

          {/* Explore Navigation */}
          <nav aria-label={site.copy?.footerExplore || "Explore"}>
            <h2 className="text-white font-bold mb-4">{site.copy?.footerExplore || "Explore"}</h2>
            <ul className="space-y-3">
              {explorePages.map((p) => (
                  <li key={p.id}>
                    <Link to={p.path} className="hover:text-white transition-colors">
                      {p.label}
                    </Link>
                  </li>
                ))}
            </ul>
            <EventAction className="block mt-3 text-red-400 hover:text-red-300 transition-colors" />
          </nav>

          {/* Contact Details */}
          <section aria-label={site.copy?.footerContact || "Contact"}>
            <h2 className="text-white font-bold mb-4">{site.copy?.footerContact || "Contact"}</h2>
            <ul className="space-y-3">
              {(site.footerContacts || []).map((contact) => (
                <li key={contact.label + '-' + contact.text}>
                  <span className="block text-xs uppercase tracking-wider text-zinc-500">
                    {contact.label}
                  </span>
                  <span className="break-all text-zinc-300">
                    {contactValue(contact)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <div className="border-t border-zinc-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left text-xs public-label text-zinc-500">
          <div className="flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-4">
            <span>
              © 2026 Katalyst Consulting Forum. Student-run strategic consulting initiative at KIIT University.
            </span>
            <nav
              aria-label="Legal"
              className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-1 text-zinc-400 lg:border-l lg:border-zinc-800 lg:pl-4 shrink-0"
            >
              {(() => {
                const privacyUrl = site.privacyUrl?.trim();
                const isInternalPrivacy =
                  !privacyUrl ||
                  privacyUrl === '/privacy' ||
                  privacyUrl === `${site.url}/privacy`;
                if (isInternalPrivacy) {
                  return (
                    <Link
                      className="hover:text-zinc-200 transition-colors"
                      to="/privacy"
                    >
                      Privacy policy
                    </Link>
                  );
                }
                return (
                  <a
                    className="hover:text-zinc-200 transition-colors"
                    href={privacyUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Privacy policy
                  </a>
                );
              })()}
              <Link
                className="hover:text-zinc-200 transition-colors"
                to="/terms"
              >
                Terms of service
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <img
              src="/kiit-logo.png"
              alt="KIIT - Kalinga Institute of Industrial Technology"
              className="h-8 w-auto object-contain"
            />
            <img
              src="/ksac-logo.png"
              alt="KSAC"
              className="h-9 w-auto object-contain"
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
