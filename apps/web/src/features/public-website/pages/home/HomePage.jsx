import React from 'react';
import Hero from './Hero.jsx';
import AboutSection from './AboutSection.jsx';
import WorkingTable from './working-table/WorkingTable.jsx';
import CallToAction from './CallToAction.jsx';

export default function HomePage({ onExplorePillars, onOpenJoin, onOpenContact }) {
  return (
    <div data-page="home">
      <Hero onExplorePillars={onExplorePillars} />
      <AboutSection onOpenJoin={onOpenJoin} />
      <WorkingTable />
      <CallToAction onOpenContact={onOpenContact} />
    </div>
  );
}
