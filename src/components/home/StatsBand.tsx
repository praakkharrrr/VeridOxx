import { STATS } from '../../lib/data';
import { Container, Counter, Reveal } from '../ui';

export function StatsBand() {
  return (
    <section className="relative border-b border-ink-900/[0.07] bg-cream-50">
      <Container>
        <div className="grid grid-cols-2 lg:grid-cols-4">
          {STATS.map((s, i) => (
            <Reveal
              key={s.label}
              delay={i * 0.08}
              className={`px-2 py-10 sm:px-7 sm:py-14 ${
                i % 2 === 1 ? 'border-l border-ink-900/[0.08]' : i > 0 ? 'lg:border-l lg:border-ink-900/[0.08]' : ''
              } ${i >= 2 ? 'border-t border-ink-900/[0.08] lg:border-t-0' : ''}`}
            >
              <p className="font-display text-[2.6rem] leading-none tracking-[-0.02em] text-ink-900 sm:text-6xl">
                <Counter value={s.value} decimals={s.decimals} suffix={s.suffix} />
              </p>
              <p className="mt-3 text-sm font-bold text-ink-900">{s.label}</p>
              <p className="mt-1 text-[13px] text-ink-900/50">{s.sub}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
