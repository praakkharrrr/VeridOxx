import { Code2, Cpu, GraduationCap, Hexagon, ShieldCheck, Terminal, Trophy } from 'lucide-react';
import { INSTITUTIONS, type InstitutionIcon } from '../../lib/data';
import { Container } from '../ui';

const ICONS: Record<InstitutionIcon, typeof Code2> = {
  code: Code2,
  shield: ShieldCheck,
  terminal: Terminal,
  graduation: GraduationCap,
  cpu: Cpu,
  trophy: Trophy,
};

export function LogoMarquee() {
  const items = [...INSTITUTIONS, ...INSTITUTIONS];

  return (
    <section className="relative overflow-hidden border-y border-white/[0.06] bg-ink-950 py-10">
      <Container>
        <p className="text-center font-mono text-[11px] font-medium uppercase tracking-[0.24em] text-cream-100/40">
          Built for every kind of event &amp; organization
        </p>
      </Container>

      <div className="marquee-wrap relative mt-8">
        <div className="mask-fade-x overflow-hidden">
          <div className="animate-marquee flex w-max items-center gap-14 pr-14">
            {items.map((inst, i) => {
              const Icon = ICONS[inst.icon];
              return (
                <div
                  key={`${inst.name}-${i}`}
                  className="flex shrink-0 items-center gap-2.5 text-cream-100/55 transition-colors hover:text-cream-50"
                >
                  <Icon className="h-5 w-5 text-gold-400/80" strokeWidth={1.8} />
                  <span className="whitespace-nowrap text-[17px] font-bold tracking-[-0.02em]">{inst.short}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* subtle owl-eye accents */}
      <Hexagon className="pointer-events-none absolute -left-10 top-1/2 h-40 w-40 -translate-y-1/2 text-gold-400/[0.04]" strokeWidth={0.6} />
      <Hexagon className="pointer-events-none absolute -right-10 top-1/2 h-40 w-40 -translate-y-1/2 text-gold-400/[0.04]" strokeWidth={0.6} />
    </section>
  );
}
