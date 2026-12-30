import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Quote } from 'lucide-react';
import { TESTIMONIALS } from '../../lib/data';
import { Container, Reveal, SectionHeading, Stars } from '../ui';

export function Testimonials() {
  const count = TESTIMONIALS.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const t = TESTIMONIALS[index];

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), 6500);
    return () => window.clearInterval(id);
  }, [paused, count]);

  const go = (dir: number) => setIndex((i) => (i + dir + count) % count);

  return (
    <section id="testimonials" className="relative overflow-hidden bg-cream-100 py-24 sm:py-28 lg:py-32">
      <div className="pointer-events-none absolute inset-0 bg-dots-light opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />

      <Container className="relative">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <Reveal>
            <SectionHeading
              eyebrow="Testimonials"
              title={
                <>
                  Loved by <span className="italic text-gold-600">organizers</span>
                </>
              }
              subtitle="Real feedback from teams running certificate programs at scale."
            />
          </Reveal>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous testimonial"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-ink-900/15 bg-white text-ink-900 transition hover:-translate-y-0.5 hover:border-ink-900/40"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next testimonial"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-ink-900 text-cream-50 transition hover:-translate-y-0.5 hover:bg-ink-800"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <Reveal delay={0.08}>
          <div
            className="mt-10"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocusCapture={() => setPaused(true)}
            onBlurCapture={() => setPaused(false)}
          >
            <div className="relative overflow-hidden rounded-[30px] border border-ink-900/10 bg-white p-7 shadow-[0_40px_80px_-40px_rgba(7,12,26,0.3)] sm:p-10 lg:p-14">
              <Quote className="pointer-events-none absolute right-7 top-7 h-16 w-16 text-gold-400/25 sm:h-24 sm:w-24" strokeWidth={1.4} />

              <div className="relative min-h-[300px] sm:min-h-[280px]">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.figure
                    key={index}
                    initial={{ opacity: 0, x: 36 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -36 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Stars />
                    <blockquote className="mt-5 max-w-4xl font-display text-[1.6rem] leading-[1.22] tracking-[-0.005em] text-ink-900 sm:text-[2rem] lg:text-[2.25rem]">
                      “{t.quote}”
                    </blockquote>
                    <figcaption className="mt-7 flex items-center gap-3.5">
                      <span
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold"
                        style={{ backgroundColor: t.bg, color: t.fg }}
                      >
                        {t.initials}
                      </span>
                      <div>
                        <p className="text-[15px] font-extrabold text-ink-900">{t.name}</p>
                        <p className="text-[13px] text-ink-900/50">{t.role}</p>
                      </div>
                    </figcaption>
                  </motion.figure>
                </AnimatePresence>
              </div>

              <div className="mt-8 flex items-center gap-2">
                {TESTIMONIALS.map((item, i) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Show testimonial from ${item.name}`}
                    aria-current={i === index}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      i === index ? 'w-8 bg-gold-500' : 'w-2.5 bg-ink-900/15 hover:bg-ink-900/30'
                    }`}
                  />
                ))}
                <span className="ml-auto font-mono text-[11px] text-ink-900/40">
                  {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
                </span>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
