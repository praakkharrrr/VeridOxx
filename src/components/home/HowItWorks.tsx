import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { ArrowRight, Check, FileSpreadsheet, Mail, MousePointerClick } from 'lucide-react';
import { STEPS } from '../../lib/data';
import { THEME_LIST } from '../../lib/certificate';
import { Container, Reveal, SectionHeading } from '../ui';

const STEP_DURATION = 6200;

/* ----------------------------- step visuals ----------------------------- */

function StepOneVisual() {
  return (
    <div className="flex h-full flex-col gap-5">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-gold-300">New event</p>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-cream-100/50">
          Step 1 of 3
        </span>
      </div>

      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream-100/40">Event name</p>
        <div className="mt-2 flex h-12 items-center justify-between rounded-xl border border-gold-400/40 bg-ink-900/80 px-4">
          <span className="truncate text-[15px] font-semibold">TechBootcamp — Cohort 12</span>
          <span className="h-5 w-[2px] animate-pulse bg-gold-400" />
        </div>
      </div>

      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream-100/40">Certificate template</p>
        <div className="mt-2.5 grid grid-cols-3 gap-3">
          {THEME_LIST.slice(0, 3).map((t, i) => (
            <div
              key={t.id}
              className={`relative rounded-xl p-2.5 transition ${
                i === 0 ? 'bg-gold-400/10 ring-2 ring-gold-400' : 'bg-white/[0.04] ring-1 ring-white/10'
              }`}
            >
              <div
                className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-md"
                style={{ backgroundColor: t.paper, border: `1.5px solid ${t.accent}` }}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: t.accent }} />
                <span className="h-1 w-8 rounded-full opacity-70" style={{ backgroundColor: t.ink }} />
                <span className="h-1 w-6 rounded-full opacity-50" style={{ backgroundColor: t.muted }} />
              </div>
              <p className="mt-2 truncate text-[10.5px] font-semibold text-cream-100/70">{t.name}</p>
              {i === 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-gold-400 text-ink-950">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream-100/40">Brand colour</p>
          <div className="mt-2 flex gap-2">
            {['#F9C35B', '#6D78F2', '#2E9E68', '#E88AA0', '#F2F2F2'].map((c, i) => (
              <span
                key={c}
                className={`h-6 w-6 rounded-full ${i === 0 ? 'ring-2 ring-gold-300 ring-offset-2 ring-offset-ink-850' : ''}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2">
          <span className="relative h-5 w-9 rounded-full bg-verify-500">
            <span className="absolute right-0.5 top-0.5 h-4 w-4 rounded-full bg-white" />
          </span>
          <span className="text-xs font-semibold text-cream-100/75">Auto-email certificates</span>
        </div>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-ink-900/70 px-4 py-3">
        <span className="text-xs text-cream-100/50">Template, branding &amp; delivery configured.</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-400 px-3.5 py-1.5 text-xs font-bold text-ink-950">
          Continue <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </div>
  );
}

const UPLOAD_ROWS = [
  { name: 'Priya Sharma', email: 'priya@techbootcamp.in', color: '#F9C35B' },
  { name: 'Arjun Mehta', email: 'arjun@hackwithindia.org', color: '#8B95F5' },
  { name: 'Sara Iqbal', email: 'sara.iqbal@meridian.edu', color: '#5BC492' },
  { name: 'Daniel Okafor', email: 'daniel.okafor@northwind.co', color: '#F08CA0' },
  { name: 'Mei Lin Chen', email: 'meilin@dsc-chapter.org', color: '#F9C35B' },
];

function StepTwoVisual() {
  return (
    <div className="flex h-full flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-verify-500/15 text-verify-300">
            <FileSpreadsheet className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold">participants.csv</p>
            <p className="font-mono text-[11px] text-cream-100/45">1,248 rows · 6 columns</p>
          </div>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-cream-100/55">
          Step 2 of 3
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03]">
        <div className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-white/[0.07] px-4 py-2.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-cream-100/40">
          <span>Participant</span>
          <span>Validated</span>
        </div>
        <ul className="divide-y divide-white/[0.06]">
          {UPLOAD_ROWS.map((r, i) => (
            <motion.li
              key={r.email}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.12 + i * 0.13, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-3 px-4 py-2.5"
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold text-ink-950"
                style={{ backgroundColor: r.color }}
              >
                {r.name
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold">{r.name}</p>
                <p className="truncate font-mono text-[10px] text-cream-100/40">{r.email}</p>
              </div>
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.55 + i * 0.16, type: 'spring', stiffness: 420, damping: 18 }}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-verify-500/20 text-verify-300"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </motion.span>
            </motion.li>
          ))}
        </ul>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-ink-900/70 px-4 py-3">
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-verify-300">
          <Check className="h-3.5 w-3.5" strokeWidth={3} /> 1,248 valid · 0 duplicates · 0 errors
        </span>
        <span className="font-mono text-[10.5px] text-cream-100/45">Field mapping 6/6 matched</span>
      </div>
    </div>
  );
}

const SEND_STATS = [
  { value: '1,248', label: 'Certificates generated' },
  { value: '1,222', label: 'Emails delivered' },
  { value: '26', label: 'Auto-retrying' },
  { value: '98.4%', label: 'Delivery rate' },
];

function StepThreeVisual() {
  return (
    <div className="flex h-full flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-gold-300">Generate &amp; send</p>
          <p className="mt-1 text-lg font-bold">TechBootcamp — Cohort 12</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-cream-100/55">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-verify-400" /> Live
        </span>
      </div>

      <div>
        <div className="flex items-end justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-cream-100/45">Batch progress</p>
          <p className="font-display text-2xl leading-none text-gold-300">100%</p>
        </div>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/10">
          <motion.div
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
            className="relative h-full rounded-full bg-gradient-to-r from-gold-500 to-gold-300"
          >
            <span className="animate-shimmer absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
          </motion.div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {SEND_STATS.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 + i * 0.1, duration: 0.4 }}
            className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3"
          >
            <p className="font-display text-[1.7rem] leading-none text-cream-50">{s.value}</p>
            <p className="mt-1.5 text-[11.5px] text-cream-100/50">{s.label}</p>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mt-auto flex items-center gap-3 rounded-xl border border-verify-500/25 bg-verify-500/[0.08] px-4 py-3"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-verify-500/20 text-verify-300">
          <Mail className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-cream-50">Email delivered — Priya Sharma</p>
          <p className="font-mono text-[10px] text-cream-100/45">VOX-2026-8F3K2A · 2s ago</p>
        </div>
        <span className="hidden shrink-0 rounded-full bg-verify-500/20 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-verify-300 sm:inline-flex">
          Delivered
        </span>
      </motion.div>
    </div>
  );
}

/* ----------------------------- section ----------------------------- */

export function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const [active, setActive] = useState(0);
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const t = window.setTimeout(() => {
      setActive((a) => (a + 1) % STEPS.length);
      setCycle((c) => c + 1);
    }, STEP_DURATION);
    return () => window.clearTimeout(t);
  }, [active, cycle, inView]);

  const select = (i: number) => {
    setActive(i);
    setCycle((c) => c + 1);
  };

  return (
    <section
      id="how-it-works"
      className="relative scroll-mt-[68px] overflow-hidden bg-ink-900 py-12 text-cream-50 sm:py-14 lg:py-16"
    >
      <div className="pointer-events-none absolute inset-0 bg-grid-dark [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black_30%,transparent_100%)]" />
      <div className="pointer-events-none absolute -right-40 top-20 h-[420px] w-[420px] rounded-full bg-gold-500/10 blur-[130px]" />

      <Container className="relative">
        <Reveal>
          <SectionHeading
            tone="dark"
            eyebrow="How it works"
            title={
              <>
                Up and running in <span className="text-gradient-gold italic">minutes</span>
              </>
            }
            subtitle="Three steps from event setup to verified certificates in participants' hands."
          />
        </Reveal>

        <div ref={ref} className="mt-10 grid gap-8 lg:mt-12 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:gap-10">
          {/* step list */}
          <div className="flex flex-col gap-3">
            {STEPS.map((step, i) => {
              const isActive = i === active;
              return (
                <button
                  key={step.n}
                  type="button"
                  onClick={() => select(i)}
                  aria-expanded={isActive}
                  className={`group relative overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 sm:p-6 ${
                    isActive
                      ? 'border-gold-400/40 bg-white/[0.06]'
                      : 'border-white/[0.07] bg-transparent hover:border-white/15 hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <span
                      className={`font-mono text-sm font-semibold tracking-wider transition-colors ${
                        isActive ? 'text-gold-300' : 'text-cream-100/35'
                      }`}
                    >
                      {step.n}
                    </span>
                    <div className="flex-1">
                      <p
                        className={`font-display text-2xl leading-none transition-colors sm:text-[1.7rem] ${
                          isActive ? 'text-cream-50' : 'text-cream-100/70 group-hover:text-cream-50'
                        }`}
                      >
                        {step.title}
                      </p>
                      <AnimatePresence initial={false}>
                        {isActive ? (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <p className="pt-3 text-[15px] leading-relaxed text-cream-100/65">{step.desc}</p>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  </div>
                  {isActive ? (
                    <motion.span
                      key={`${active}-${cycle}`}
                      initial={{ width: '0%' }}
                      animate={{ width: '100%' }}
                      transition={{ duration: STEP_DURATION / 1000, ease: 'linear' }}
                      className="absolute bottom-0 left-0 h-[2px] bg-gradient-to-r from-gold-500 to-gold-300"
                    />
                  ) : null}
                </button>
              );
            })}
            <p className="mt-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-cream-100/35">
              <MousePointerClick className="h-3.5 w-3.5" /> Click a step to preview it
            </p>
          </div>

          {/* visual panel */}
          <div className="relative min-h-[380px] overflow-hidden rounded-[26px] border border-white/10 bg-ink-850 p-5 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.7)] sm:p-7">
            <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-40" />
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="relative h-full"
              >
                {active === 0 ? <StepOneVisual /> : active === 1 ? <StepTwoVisual /> : <StepThreeVisual />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </Container>
    </section>
  );
}
