import React from 'react';
import Hero from './Hero.jsx';
import AboutPath from './about-path/AboutPath.jsx';
import WorkingTable from './working-table/WorkingTable.jsx';
import CallToAction from './CallToAction.jsx';
import TaskPortalHotspot from './TaskPortalHotspot.jsx';

export default function HomePage({ onExplorePillars, onOpenContact }) {
  return (
    <div data-page="home">
      <TaskPortalHotspot />
      <Hero onExplorePillars={onExplorePillars} />
      <AboutPath />
      <WorkingTable />
      <CallToAction onOpenContact={onOpenContact} />
    </div>
  );
}
