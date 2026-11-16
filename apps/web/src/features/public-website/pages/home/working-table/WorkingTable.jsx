import React, { useId, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DOMAINS_DATA } from './domains.js';
import WorkArtifact from './WorkArtifact.jsx';
import { useScrollReveal } from '../../../hooks/useScrollReveal.js';
import './working-table.css';

export default function WorkingTable() {
  const [activeId, setActiveId] = useState('ui-ux-systems');
  const id = useId();
  const [deskRef, deskInView] = useScrollReveal({ threshold: 0.15 });
  const activeIndex = DOMAINS_DATA.findIndex((domain) => domain.id === activeId);
  const active = DOMAINS_DATA[activeIndex];

  return (
    <section id="domains-section" data-component="strategic-domains" data-design="working-table"
      aria-labelledby={`${id}-heading`} className="working-table">
      <div className="wt-container">
        <header className="wt-heading">
          <h2 id={`${id}-heading`}>Seven disciplines.<br className="wt-mobile-break" /> One working table.</h2>
          <p>Explore the work behind each domain.</p>
        </header>
        <div className="wt-layout">
          <div ref={deskRef} className="wt-desk" data-in-view={deskInView} role="group" aria-label="Select a domain from the working table">
            {DOMAINS_DATA.map((domain, index) => (
              <button key={domain.id} type="button" className={`wt-object wt-object-${index}`}
                data-domain-card={domain.id} data-active={domain.id === activeId}
                aria-label={`Explore ${domain.title}`} aria-pressed={domain.id === activeId}
                aria-controls={`${id}-detail`} onClick={() => setActiveId(domain.id)}>
                <span className="wt-artifact" aria-hidden="true">
                  <WorkArtifact kind={domain.id} label={domain.spineTitle} />
                </span>
              </button>
            ))}
          </div>
          <div id={`${id}-detail`} className="wt-inspector" aria-live="polite" aria-atomic="true">
            <div key={active.id} className="wt-detail">
              <span className="wt-counter">{String(activeIndex + 1).padStart(2, '0')} <span>/ 07</span></span>
              <h3>{active.title}</h3>
              <p>{active.tagline}</p>
              <ul className="wt-specialties">{active.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
            </div>
            <Link className="wt-explore" to="/connect">
              Explore {active.shortLabel}<ArrowRight size={20} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="wt-index" role="group" aria-label="Domain index">
          {DOMAINS_DATA.map((domain, index) => (
            <button key={domain.id} type="button" aria-pressed={domain.id === activeId}
              aria-controls={`${id}-detail`} onClick={() => setActiveId(domain.id)}>
              <span className="wt-index-number">0{index + 1}</span>{domain.shortLabel}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
