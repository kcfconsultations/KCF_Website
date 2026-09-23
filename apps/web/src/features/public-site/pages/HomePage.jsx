import Hero from '../components/Hero.jsx';
import PillarsGrid from '../components/PillarsGrid.jsx';
import KineticKcfMarquee from '../components/KineticKcfMarquee.jsx';
import CallToAction from '../components/CallToAction.jsx';

export default function HomePage({ onExplorePillars, onOpenJoin, onOpenContact }) {
  return (
    <div data-page="home">
      <Hero onExplorePillars={onExplorePillars} />
      <KineticKcfMarquee />
      <PillarsGrid onOpenJoin={onOpenJoin} />
      <CallToAction onOpenContact={onOpenContact} />
    </div>
  );
}
