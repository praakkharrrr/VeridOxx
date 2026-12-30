import { Check } from 'lucide-react';
import { OwlEyes } from '../Logo';
import { ButtonLink, Container, Eyebrow, Reveal } from '../ui';

const CHECKS = ['5 free certificates included', 'Free public & student verification', 'Pay-as-you-grow INR credits', 'Setup in minutes'];

export function FinalCTA() {
  return (
    <section className="relative overflow-hidden bg-ink-950 py-24 text-cream-50 sm:py-32">
      <div className="pointer-events-none absolute inset-0 bg-grid-dark [mask-image:radial-gradient(ellipse_65%_70%_at_50%_50%,black_25%,transparent_80%)]" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.06]">
        <OwlEyes className="h-[440px] w-[680px]" />
      </div>
      <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[640px] -translate-x-1/2 rounded-full bg-gold-500/15 blur-[110px]" />

      <Container className="relative">
        <Reveal className="mx-auto max-w-3xl text-center">
          <Eyebrow tone="dark" className="justify-center">
            Get started today
          </Eyebrow>
          <h2 className="mt-5 font-display text-[2.6rem] leading-[1.02] tracking-[-0.01em] sm:text-5xl lg:text-[4rem]">
            Ready to modernise your <span className="text-gradient-gold italic">certificate</span> workflow?
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-cream-100/65 sm:text-lg">
            Start with 5 free certificate generations, design with premade templates or upload your own, and verify
            every credential online for free.
          </p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink to="/signup" size="lg" withArrow>
              Start with 5 free certificates
            </ButtonLink>
            <ButtonLink to="/pricing" variant="outline-dark" size="lg">
              View INR pricing
            </ButtonLink>
          </div>
          <ul className="mt-8 flex flex-wrap justify-center gap-x-7 gap-y-2.5 text-sm text-cream-100/65">
            {CHECKS.map((c) => (
              <li key={c} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-gold-400" strokeWidth={3} />
                {c}
              </li>
            ))}
          </ul>
        </Reveal>
      </Container>
    </section>
  );
}
