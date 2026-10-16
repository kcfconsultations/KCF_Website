import Hero from '../components/Hero.jsx';
import AboutSection from '../components/AboutSection.jsx';
import StrategicDomainsAccordion from '../components/StrategicDomainsAccordion.jsx';
import CallToAction from '../components/CallToAction.jsx';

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

