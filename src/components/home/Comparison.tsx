import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { WITHOUT_ITEMS, WITH_ITEMS } from '../../lib/data';
import { OwlMark } from '../Logo';
import { Container, Reveal, SectionHeading } from '../ui';

export function Comparison() {
  return (
    <section className="relative overflow-hidden bg-cream-50 py-24 sm:py-28 lg:py-32">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Why VeridOxx"
            title={
              <>
                Stop doing it <span className="italic text-gold-600">the hard way</span>
              </>
            }
            subtitle="Manual certificate workflows cost time, invite errors, and have zero verification. Here's what changes."
          />
        </Reveal>

        <div className="relative mt-14 grid gap-6 lg:mt-16 lg:grid-cols-2 lg:gap-8">
          {/* without */}
          <Reveal>
            <div className="h-full rounded-[26px] border border-ink-900/10 bg-white/70 p-7 sm:p-9">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-berry-500/10 text-berry-500">
                  <X className="h-5 w-5" strokeWidth={2.5} />
                </span>
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ink-900/40">The old way</p>
                  <h3 className="text-xl font-extrabold text-ink-900/70">Without VeridOxx</h3>
                </div>
              </div>
              <ul className="mt-7 space-y-5">
                {WITHOUT_ITEMS.map((item) => (
                  <li key={item.title} className="flex items-start gap-3.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-berry-500/10 text-berry-500">
                      <X className="h-3 w-3" strokeWidth={3} />
                    </span>
                    <div>
                      <p className="text-[15px] font-semibold leading-snug text-ink-900/55 line-through decoration-ink-900/25 decoration-1">
                        {item.title}
                      </p>
                      <p className="mt-1 text-[13px] text-ink-900/40">{item.sub}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          {/* with */}
          <Reveal delay={0.1}>
            <div className="relative h-full overflow-hidden rounded-[26px] border border-gold-400/40 bg-ink-900 p-7 text-cream-50 shadow-[0_40px_90px_-30px_rgba(7,12,26,0.6)] sm:p-9">
              <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-gold-500/20 blur-[80px]" />
              <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_65%)]" />

              <div className="relative flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gold-400">
                  <OwlMark className="h-7 w-7" />
                </span>
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-gold-300/80">The VeridOxx way</p>
                  <h3 className="text-xl font-extrabold">With VeridOxx</h3>
                </div>
              </div>
              <ul className="relative mt-7 space-y-5">
                {WITH_ITEMS.map((item, i) => (
                  <motion.li
                    key={item.title}
                    initial={{ opacity: 0, x: 14 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ delay: 0.08 + i * 0.07, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="flex items-start gap-3.5"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-verify-500/20 text-verify-300">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    <div>
                      <p className="text-[15px] font-semibold leading-snug text-cream-50">{item.title}</p>
                      <p className="mt-1 text-[13px] text-cream-100/50">{item.sub}</p>
                    </div>
                  </motion.li>
                ))}
              </ul>
            </div>
          </Reveal>

          {/* vs badge */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 hidden h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-cream-50 bg-gold-400 font-display text-xl italic text-ink-950 shadow-lg lg:flex">
            vs
          </div>
        </div>
      </Container>
    </section>
  );
}
