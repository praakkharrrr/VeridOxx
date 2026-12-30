import { Hero } from '../components/home/Hero';
import { LogoMarquee } from '../components/home/LogoMarquee';
import { StatsBand } from '../components/home/StatsBand';
import { Features } from '../components/home/Features';
import { HowItWorks } from '../components/home/HowItWorks';
import { Comparison } from '../components/home/Comparison';
import { Security } from '../components/home/Security';
import { UseCases } from '../components/home/UseCases';
import { FAQ } from '../components/home/FAQ';
import { FinalCTA } from '../components/home/FinalCTA';

export function Home() {
  return (
    <>
      <Hero />
      <LogoMarquee />
      <StatsBand />
      <Features />
      <HowItWorks />
      <Comparison />
      <Security />
      <UseCases />
      <FAQ />
      <FinalCTA />
    </>
  );
}
