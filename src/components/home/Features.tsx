import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { FEATURES } from '../../lib/data';
import { CheckLine, Container, Reveal, SectionHeading } from '../ui';
import { BatchDemo, DesignDemo, VerifyDemo } from './FeatureDemos';

const VISUALS: Record<string, ReactNode> = {
  generate: <BatchDemo />,
  verify: <VerifyDemo />,
  design: <DesignDemo />,
};

export function Features() {
  return (
    <section id="features" className="relative scroll-mt-[68px] overflow-hidden bg-cream-50 py-12 sm:py-14 lg:py-16">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-dots-light opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent)]" />

      <Container className="relative">
        <Reveal>
          <SectionHeading
            eyebrow="Platform Features"
            title={
              <>
                Everything you need,
                <br />
                <span className="italic text-gold-600">nothing you don&apos;t</span>
              </>
            }
          />
        </Reveal>

        <div className="mt-10 space-y-12 lg:mt-12 lg:space-y-16">
          {FEATURES.map((f, i) => {
            const flipped = i % 2 === 1;
            return (
              <div key={f.id} className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12 xl:gap-16">
                <Reveal className={flipped ? 'lg:order-2' : ''}>
                  <p className="flex items-center gap-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-gold-700">
                    <span className="h-px w-6 bg-gold-500" />
                    {f.eyebrow}
                  </p>
                  <h3 className="mt-5 font-display text-[2.1rem] leading-[1.05] tracking-[-0.01em] text-ink-900 sm:text-4xl lg:text-[2.9rem]">
                    {f.title} <span className="italic text-gold-600">{f.titleAccent}</span>
                  </h3>
                  <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-ink-900/60">{f.body}</p>
                  <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                    {f.bullets.map((b) => (
                      <CheckLine key={b}>{b}</CheckLine>
                    ))}
                  </ul>
                  <Link
                    to={f.linkTo}
                    className="group mt-8 inline-flex items-center gap-2 text-[15px] font-bold text-ink-900 transition-colors hover:text-gold-700"
                  >
                    {f.linkLabel}
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                </Reveal>

                <Reveal delay={0.12} className={flipped ? 'lg:order-1' : ''}>
                  {VISUALS[f.id]}
                </Reveal>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
