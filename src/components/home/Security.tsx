import { Activity, BadgeCheck, Fingerprint, Lock, ScrollText, UsersRound } from 'lucide-react';
import { SECURITY_ITEMS, type SecurityItem } from '../../lib/data';
import { Container, Reveal, SectionHeading } from '../ui';

const ICONS: Record<SecurityItem['icon'], typeof Lock> = {
  lock: Lock,
  fingerprint: Fingerprint,
  badge: BadgeCheck,
  scroll: ScrollText,
  users: UsersRound,
  activity: Activity,
};

const STRIP = ['AES-256 at rest', 'TLS 1.3 in transit', 'Ed25519 signatures', 'SOC 2-aligned controls', 'GDPR-ready'];

export function Security() {
  return (
    <section id="security" className="relative scroll-mt-[68px] overflow-hidden bg-ink-900 py-24 text-cream-50 sm:py-28 lg:py-32">
      <div className="pointer-events-none absolute inset-0 bg-grid-dark [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black_30%,transparent_100%)]" />
      <div className="pointer-events-none absolute -left-40 top-1/3 h-[420px] w-[420px] rounded-full bg-ink-500/30 blur-[130px]" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-[360px] w-[360px] rounded-full bg-gold-500/10 blur-[120px]" />

      <Container className="relative">
        <Reveal>
          <SectionHeading
            tone="dark"
            eyebrow="Security & Compliance"
            title={
              <>
                Built <span className="text-gradient-gold italic">secure</span> by default
              </>
            }
            subtitle="Enterprise-grade security without the enterprise price tag."
          />
        </Reveal>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3 lg:gap-5">
          {SECURITY_ITEMS.map((item, i) => {
            const Icon = ICONS[item.icon];
            return (
              <Reveal key={item.title} delay={i * 0.06}>
                <div className="group relative h-full overflow-hidden rounded-2xl border border-white/[0.09] bg-white/[0.03] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-gold-400/40 hover:bg-white/[0.06] sm:p-7">
                  <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gold-500/0 blur-2xl transition-all duration-500 group-hover:bg-gold-500/20" />
                  <span className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-gold-400/25 bg-gold-400/10 text-gold-300 transition-transform duration-300 group-hover:scale-110">
                    <Icon className="h-5 w-5" strokeWidth={1.9} />
                  </span>
                  <h3 className="relative mt-5 text-lg font-bold text-cream-50">{item.title}</h3>
                  <p className="relative mt-2 text-[14.5px] leading-relaxed text-cream-100/60">{item.desc}</p>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.1}>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-3 gap-y-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-5 py-4">
            {STRIP.map((s, i) => (
              <span key={s} className="flex items-center gap-3">
                <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.18em] text-cream-100/45">
                  {s}
                </span>
                {i < STRIP.length - 1 ? <span className="h-1 w-1 rounded-full bg-gold-400/60" /> : null}
              </span>
            ))}
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
