import Hero from '../components/Hero';
import PillarsGrid from '../components/PillarsGrid';
import KineticKcfMarquee from '../components/KineticKcfMarquee';
import CallToAction from '../components/CallToAction';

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
