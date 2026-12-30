import { OwlEyes } from '../components/Logo';
import { ButtonLink, Container, Eyebrow } from '../components/ui';

export function NotFound() {
  return (
    <section className="relative flex min-h-[86vh] items-center overflow-hidden bg-ink-900 pb-20 pt-32 text-cream-50">
      <div className="pointer-events-none absolute inset-0 bg-grid-dark [mask-image:radial-gradient(ellipse_70%_65%_at_50%_40%,black_35%,transparent_100%)]" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.07]">
        <OwlEyes className="h-[420px] w-[640px]" />
      </div>
      <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[720px] -translate-x-1/2 rounded-full bg-gold-500/15 blur-[130px]" />

      <Container className="relative text-center">
        <Eyebrow tone="dark" className="justify-center">
          Error 404
        </Eyebrow>
        <h1 className="mx-auto mt-5 max-w-3xl font-display text-[3rem] leading-[1.02] tracking-[-0.01em] sm:text-6xl lg:text-7xl">
          This page <span className="text-gradient-gold italic">flew the nest.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-cream-100/65">
          The page you&apos;re looking for doesn&apos;t exist or has been moved. Try one of these instead:
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink to="/" withArrow>
            Back to home
          </ButtonLink>
          <ButtonLink to="/verify" variant="outline-dark">
            Verify a certificate
          </ButtonLink>
          <ButtonLink to="/studio" variant="outline-dark">
            Open the Studio
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
