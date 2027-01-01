import { BadgeCheck, Check, Sparkles } from 'lucide-react';
import { CertificateMock } from '../CertificateMock';
import { ButtonLink, Container } from '../ui';

const TRUST = ['5 free certificates to start', 'Free QR verification forever', 'UPI, Cards & NetBanking (INR)'];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-ink-900 pb-24 pt-32 text-cream-50 sm:pb-28 sm:pt-40 lg:pb-36 lg:pt-44">
      {/* backdrop */}
      <div className="pointer-events-none absolute inset-0 bg-grid-dark [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,black_35%,transparent_100%)]" />
      <div className="pointer-events-none absolute -top-52 left-1/2 h-[620px] w-[1000px] -translate-x-1/2 rounded-full bg-gold-500/[0.17] blur-[150px]" />
      <div className="pointer-events-none absolute -left-40 top-1/2 h-[420px] w-[420px] rounded-full bg-ink-500/30 blur-[130px]" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-[360px] w-[360px] rounded-full bg-gold-500/10 blur-[120px]" />

      <Container className="relative">
        <div className="grid items-center gap-16 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10 xl:gap-16">
          {/* copy */}
          <div>
            <div className="inline-flex flex-wrap items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.05] py-1.5 pl-2 pr-4 backdrop-blur">
              <span className="relative flex h-6 w-6 items-center justify-center">
                <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-verify-400/40" />
                <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-verify-500/25 text-verify-300">
                  <BadgeCheck className="h-3.5 w-3.5" />
                </span>
              </span>
              <span className="text-[13px] font-medium text-cream-100/85">
                <span className="font-bold text-cream-50">VeridOxx</span> by{' '}
                <a
                  href="https://www.eleccio.in/"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-gold-300 underline decoration-gold-400/50 underline-offset-4 hover:text-gold-200"
                >
                  Eleccio
                </a>
                <span className="mx-1.5 text-cream-100/35">·</span>
                Built for colleges, hackathons &amp; event organizers
              </span>
            </div>

            <h1 className="mt-7 font-display text-[2.9rem] leading-[0.99] tracking-[-0.015em] sm:text-6xl lg:text-[4.35rem]">
              Issue, verify &amp; manage
              <br className="hidden sm:block" />{' '}
              <span className="text-gradient-gold italic">certificates</span> at scale
            </h1>

            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-cream-100/70 sm:text-lg">
              Certificate Automation. Simplified. Bulk generation with background workers, drag-and-drop templates,
              QR verification, and tracked email delivery for events and organizations.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <ButtonLink to="/signup" size="lg" withArrow>
                Get started
              </ButtonLink>
              <ButtonLink to="/app/studio" variant="outline-dark" size="lg">
                <Sparkles className="h-4 w-4 text-gold-300" />
                Open Studio
              </ButtonLink>
            </div>

            <ul className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[13.5px] text-cream-100/60">
              {TRUST.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-gold-400" strokeWidth={3} />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          {/* certificate mock */}
          <div className="relative lg:pl-4">
            <CertificateMock />
          </div>
        </div>
      </Container>
    </section>
  );
}
