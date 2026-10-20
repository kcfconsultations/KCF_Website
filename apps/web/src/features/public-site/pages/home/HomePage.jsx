import React from 'react';
import Hero from './Hero.jsx';
import AboutSection from './AboutSection.jsx';
import StrategicDomainsAccordion from './StrategicDomainsAccordion.jsx';
import CallToAction from './CallToAction.jsx';

export default function HomePage({ onExplorePillars, onOpenJoin, onOpenContact }) {
  return (
    <div data-page="home">
      <Hero onExplorePillars={onExplorePillars} />
      <AboutSection onOpenJoin={onOpenJoin} />
      <StrategicDomainsAccordion onOpenJoin={onOpenJoin} />
      <CallToAction onOpenContact={onOpenContact} />
    </div>
  );
}
