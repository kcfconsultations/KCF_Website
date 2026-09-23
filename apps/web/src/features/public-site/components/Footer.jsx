import React from 'react';
import {Link} from 'react-router-dom';
import {useSite,useEntries,EventAction} from '../content/ContentProvider.jsx';
import {socialLinks} from '../lib/social-links.js';
export default function Footer(){
  const site=useSite();const pages=useEntries('page');
  const contactValue=(contact)=>contact.url
    ? contact.url.startsWith('/')
      ? <Link to={contact.url}>{contact.text}</Link>
      : <a href={contact.url} target="_blank" rel="noreferrer">{contact.text}</a>
    : <span>{contact.text}</span>;
  return <footer data-component="site-footer" className="bg-[#050507] border-t border-zinc-800 text-zinc-400 text-sm">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16"><div className="grid grid-cols-1 md:grid-cols-3 gap-10">
      <div data-part="brand" className="space-y-4"><div className="flex items-center gap-3"><img src={site.logoUrl} alt={site.legalName} className="w-8 h-8 object-contain"/><span className="text-xl font-extrabold text-white">{site.shortName}</span></div><p>{site.footerDescription}</p><div className="flex gap-4">{socialLinks(site).map(link=><a key={link.url} href={link.url} target="_blank" rel="noreferrer">{link.name}</a>)}</div></div>
      <nav aria-label={site.copy.footerExplore}><h2 className="text-white font-bold mb-4">{site.copy.footerExplore}</h2><ul className="space-y-3">{pages.filter(p=>p.enabled).map(p=><li key={p.id}><Link to={p.path}>{p.label}</Link></li>)}</ul><EventAction className="block mt-3"/></nav>
      <section aria-label={site.copy.footerContact}><h2 className="text-white font-bold mb-4">{site.copy.footerContact}</h2><ul className="space-y-3">{site.footerContacts.map(contact=><li key={contact.label+'-'+contact.text}><span className="block text-xs uppercase tracking-wider">{contact.label}</span><span className="break-all text-zinc-300">{contactValue(contact)}</span></li>)}</ul>{site.privacyUrl&&<a className="block mt-3" href={site.privacyUrl}>Privacy policy</a>}</section>
    </div></div><div className="border-t border-zinc-900 px-6 py-6 text-center text-xs font-mono">{site.footerTag}</div>
  </footer>;
}
