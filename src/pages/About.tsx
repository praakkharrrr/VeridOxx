import { HeartHandshake, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { FinalCTA } from '../components/home/FinalCTA';
import { StatsBand } from '../components/home/StatsBand';
import { ButtonLink, Container, Eyebrow, Reveal, SectionHeading } from '../components/ui';

const VALUES = [
  {
    icon: ShieldCheck,
    title: 'Trust by default',
    text: 'Every certificate is signed, anchored and auditable from the moment it is issued. Security is the product, not a feature.',
  },
  {
    icon: Sparkles,
    title: 'Craft in the details',
    text: 'A certificate is a keepsake. Our templates, typography and print-ready exports are designed to be framed, not filed.',
  },
  {
    icon: Zap,
    title: 'Speed at scale',
    text: 'Ten thousand participants should never mean ten thousand clicks. We obsess over the minutes saved per event.',
  },
  {
    icon: HeartHandshake,
    title: 'Open verification',
    text: 'Verification is free forever — for employers, registrars and participants. Trust should never sit behind a paywall.',
  },
];

const MILESTONES = [
  {
    year: '2024',
    title: 'The first batch',
    text: 'VeridOxx started as a focused build to eliminate manual spreadsheet certificate workflows for hackathons and college events.',
  },
  {
    year: '2025',
    title: 'Versioned studio & QR verification',
    text: 'We introduced immutable template versions, configurable duplicate detection, and database-backed QR verification.',
  },
  {
    year: '2026',
    title: 'Scale-ready automation',
    text: 'Background generation queues, multi-tenant RBAC organizations, exports, and honest email delivery tracking.',
  },
];

const TEAM = [
  { name: 'Ananya Rao', role: 'Co-founder & Product', initials: 'AR', bg: '#F9C35B', fg: '#0B1226', bio: 'Focused on organizer workflows and academic credentials.' },
  { name: 'Kabir Menon', role: 'Co-founder & Engineering', initials: 'KM', bg: '#6D78F2', fg: '#FFFFFF', bio: 'Distributed background systems and security architecture.' },
  { name: 'Ishita Verma', role: 'Head of Design', initials: 'IV', bg: '#2E9E68', fg: '#FFFFFF', bio: 'Crafts templates and interfaces people love using.' },
  { name: 'Tobi Adeyemi', role: 'Organizer Success', initials: 'TA', bg: '#0B1226', fg: '#F9C35B', bio: 'Helps institutions run smooth certificate days.' },
];

export function About() {
  return (
    <>
      {/* hero */}
      <section className="relative overflow-hidden bg-ink-900 pb-24 pt-32 text-cream-50 sm:pb-28 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 bg-grid-dark [mask-image:radial-gradient(ellipse_70%_65%_at_50%_0%,black_35%,transparent_100%)]" />
        <div className="pointer-events-none absolute -top-48 left-1/2 h-[540px] w-[900px] -translate-x-1/2 rounded-full bg-gold-500/[0.16] blur-[150px]" />

        <Container className="relative text-center">
          <Eyebrow tone="dark" className="justify-center">
            About VeridOxx by Eleccio
          </Eyebrow>
          <h1 className="mx-auto mt-5 max-w-4xl font-display text-[2.7rem] leading-[1.02] tracking-[-0.01em] sm:text-5xl lg:text-[4rem]">
            We make credentials <span className="text-gradient-gold italic">trustworthy</span> again.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-cream-100/65 sm:text-lg">
            VeridOxx by{' '}
            <a
              href="https://www.eleccio.in/"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-gold-300 underline decoration-gold-400/50 underline-offset-4 hover:text-gold-200"
            >
              Eleccio
            </a>{' '}
            is a certificate automation platform for colleges, hackathons, workshops, and training providers.
            Turn validated participant sheets and versioned templates into verifiable PDFs at scale.
          </p>
          <a
            href="https://www.eleccio.in/"
            target="_blank"
            rel="noreferrer"
            className="mx-auto mt-8 inline-flex items-center transition opacity-95 hover:opacity-100"
            aria-label="VeridOxx by Eleccio"
          >
            <img src="/veridoxx-by-eleccio-light.png" alt="VeridOxx by Eleccio" className="h-20 w-auto object-contain" />
          </a>
        </Container>
      </section>

      {/* story */}
      <section className="relative bg-cream-50 py-20 sm:py-24 lg:py-28">
        <Container>
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <Reveal>
              <Eyebrow>Our story</Eyebrow>
              <h2 className="mt-4 font-display text-[2.2rem] leading-[1.05] tracking-[-0.01em] text-ink-900 sm:text-4xl lg:text-[2.9rem]">
                Built on a deadline, <span className="italic text-gold-600">obsessed with trust</span>
              </h2>
              <div className="mt-5 space-y-4 text-[16px] leading-relaxed text-ink-900/65">
                <p>
                  In 2024, one of us was organising a hackathon and the other was watching a registrar&apos;s office
                  email 900 PDFs one by one. Both had the same problem: certificates were the last, most forgettable
                  step of an event that people had worked months on.
                </p>
                <p>
                  We built VeridOxx by Eleccio so that issuing a credential feels like the celebration it should be — clean import
                  validation, flexible template versioning, background generation, and QR verification backed by your
                  live database.
                </p>
                <p>
                  Every issued certificate gets a unique ID, an opaque hashed verification token, and a full audit log
                  for revocation or reissue when corrections are needed.
                </p>
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink to="/app/studio" variant="dark" withArrow>
                  Try the Studio
                </ButtonLink>
                <ButtonLink to="/contact" variant="outline-light">
                  Talk to the team
                </ButtonLink>
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="relative">
                <div className="overflow-hidden rounded-[28px] border border-ink-900/10 shadow-lift">
                  <img
                    src="/images/team.jpg"
                    alt="The VeridOxx team planning a certificate program together"
                    className="aspect-[4/3] w-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="absolute -bottom-6 left-5 right-5 flex items-center justify-between gap-4 rounded-2xl border border-gold-400/40 bg-ink-900 px-5 py-4 text-cream-50 shadow-lift sm:left-8 sm:right-auto sm:min-w-[280px]">
                  <div>
                    <p className="font-display text-4xl leading-none text-gold-300">200K+</p>
                    <p className="mt-1.5 text-[13px] text-cream-100/60">certificates issued since 2024</p>
                  </div>
                  <span className="hidden h-10 w-px bg-white/10 sm:block" />
                  <div className="hidden sm:block">
                    <p className="font-display text-4xl leading-none">40+</p>
                    <p className="mt-1.5 text-[13px] text-cream-100/60">institutions</p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* values */}
      <section className="relative bg-cream-100 py-20 sm:py-24">
        <Container>
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow="What we believe"
              title={
                <>
                  Four values, <span className="italic text-gold-600">one promise</span>
                </>
              }
              subtitle="A certificate is only worth the trust behind it. These are the principles that keep ours worth sharing."
            />
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v, i) => (
              <Reveal key={v.title} delay={i * 0.07}>
                <div className="h-full rounded-2xl border border-ink-900/10 bg-white p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ink-900 text-gold-300">
                    <v.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-extrabold text-ink-900">{v.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-900/60">{v.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <StatsBand />

      {/* milestones */}
      <section className="relative bg-cream-50 py-20 sm:py-24">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Milestones"
              title={
                <>
                  From one hackathon to <span className="italic text-gold-600">200K+ credentials</span>
                </>
              }
            />
          </Reveal>
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {MILESTONES.map((m, i) => (
              <Reveal key={m.year} delay={i * 0.08}>
                <div className="relative h-full overflow-hidden rounded-[24px] border border-ink-900/10 bg-white p-7 shadow-card">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-700">
                    {m.year}
                  </span>
                  <h3 className="mt-3 font-display text-[1.9rem] leading-none text-ink-900">{m.title}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-ink-900/60">{m.text}</p>
                  <span className="pointer-events-none absolute -bottom-8 -right-4 font-display text-[7rem] leading-none text-gold-400/15">
                    {i + 1}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* team */}
      <section className="relative bg-cream-100 py-20 sm:py-24">
        <Container>
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow="The flock"
              title={
                <>
                  A small team with a <span className="italic text-gold-600">night-owl streak</span>
                </>
              }
              subtitle="Designers, engineers and former event organisers who have all felt the midnight certificate panic."
            />
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM.map((member, i) => (
              <Reveal key={member.name} delay={i * 0.07}>
                <div className="h-full rounded-2xl border border-ink-900/10 bg-white p-6 text-center shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
                  <span
                    className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl text-lg font-extrabold"
                    style={{ backgroundColor: member.bg, color: member.fg }}
                  >
                    {member.initials}
                  </span>
                  <h3 className="mt-4 text-base font-extrabold text-ink-900">{member.name}</h3>
                  <p className="mt-0.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-gold-700">{member.role}</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-900/55">{member.bio}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <FinalCTA />
    </>
  );
}
