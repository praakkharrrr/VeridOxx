import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Check, GraduationCap, Trophy } from 'lucide-react';
import { USE_CASES, type UseCase } from '../../lib/data';
import { ButtonLink, CheckLine, Container, Reveal, SectionHeading } from '../ui';

const ICONS: Record<UseCase['icon'], typeof GraduationCap> = {
  graduation: GraduationCap,
  trophy: Trophy,
  briefcase: Briefcase,
};

/** Keeps the subject of each photo in frame when cropped to the tall panel. */
const IMG_POSITION: Record<string, string> = {
  universities: 'object-[50%_84%]',
  hackathons: 'object-[50%_45%]',
  corporate: 'object-[50%_50%]',
};

export function UseCases() {
  const [active, setActive] = useState(0);
  const uc = USE_CASES[active];

  return (
    <section id="use-cases" className="relative scroll-mt-[68px] bg-cream-50 py-24 sm:py-28 lg:py-32">
      <Container>
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow="Use cases"
            title={
              <>
                Built for <span className="italic text-gold-600">your</span> use case
              </>
            }
            subtitle="Purpose-built workflows for universities, hackathons, and corporate learning programs."
          />
        </Reveal>

        {/* tabs */}
        <div className="mt-9 flex flex-wrap justify-center gap-2.5" role="tablist" aria-label="Use cases">
          {USE_CASES.map((u, i) => {
            const TabIcon = ICONS[u.icon];
            const selected = i === active;
            return (
              <button
                key={u.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActive(i)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-all duration-300 ${
                  selected
                    ? 'bg-ink-900 text-cream-50 shadow-[0_14px_30px_-12px_rgba(7,12,26,0.6)]'
                    : 'border border-ink-900/10 bg-white text-ink-900/70 hover:-translate-y-0.5 hover:border-ink-900/30 hover:text-ink-900'
                }`}
              >
                <TabIcon className={`h-4 w-4 ${selected ? 'text-gold-300' : 'text-gold-600'}`} />
                {u.tab}
              </button>
            );
          })}
        </div>

        {/* panel */}
        <div className="mt-10 overflow-hidden rounded-[30px] border border-ink-900/10 bg-white shadow-[0_40px_80px_-40px_rgba(7,12,26,0.35)]">
          <AnimatePresence mode="wait">
            <motion.div
              key={uc.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="grid lg:grid-cols-[1.08fr_0.92fr]"
            >
              <div className="p-7 sm:p-10 lg:p-12">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-gold-700">{uc.tab}</p>
                <h3 className="mt-4 font-display text-[2.1rem] leading-[1.05] tracking-[-0.01em] text-ink-900 sm:text-4xl">
                  {uc.title} <span className="italic text-gold-600">{uc.titleAccent}</span>
                </h3>
                <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-ink-900/60">{uc.desc}</p>
                <ul className="mt-6 space-y-3">
                  {uc.bullets.map((b) => (
                    <CheckLine key={b}>{b}</CheckLine>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap items-center gap-6">
                  <div>
                    <p className="font-display text-4xl leading-none text-ink-900">{uc.stat}</p>
                    <p className="mt-1.5 max-w-[220px] text-[13px] leading-snug text-ink-900/50">{uc.statLabel}</p>
                  </div>
                  <ButtonLink to="/studio" variant="dark" withArrow>
                    Try this workflow
                  </ButtonLink>
                </div>
              </div>

              <div className="relative min-h-[280px] lg:min-h-[460px]">
                <img
                  src={uc.image}
                  alt={uc.imageAlt}
                  className={`absolute inset-0 h-full w-full object-cover ${IMG_POSITION[uc.id] ?? ''}`}
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-950/75 via-ink-950/10 to-transparent" />
                <div className="absolute inset-x-5 bottom-5 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-ink-950/70 px-4 py-2 text-xs font-bold text-cream-50 backdrop-blur-md">
                    <Check className="h-3.5 w-3.5 text-verify-400" strokeWidth={3} />
                    {uc.chip}
                  </span>
                  <span className="hidden rounded-full bg-gold-400 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-950 sm:inline-flex">
                    Verified
                  </span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </Container>
    </section>
  );
}
