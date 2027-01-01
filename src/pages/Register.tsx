import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { BadgeCheck, Check, ChevronDown, ShieldCheck } from 'lucide-react';
import { ButtonLink, Container, Eyebrow } from '../components/ui';
import { OwlEyes } from '../components/Logo';

const PERKS = [
  '50 free credits to start — no card needed',
  'QR verification + IPFS anchoring on every certificate',
  'Live Certificate Studio and verification portal',
  'Cancel or upgrade anytime — credits never expire',
];

const USE_CASES = [
  'University certificates',
  'Hackathon certificates',
  'Corporate training',
  'Bootcamp / cohort',
  'Something else',
];

const VOLUMES = ['Under 100 / month', '100 – 1,000 / month', '1,000 – 5,000 / month', '5,000+ / month'];

interface FormData {
  name: string;
  email: string;
  org: string;
  useCase: string;
  volume: string;
}

type Errors = Partial<Record<'name' | 'email' | 'org', string>>;

export function Register() {
  const [form, setForm] = useState<FormData>({
    name: '',
    email: '',
    org: '',
    useCase: USE_CASES[1],
    volume: VOLUMES[1],
  });
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState<FormData | null>(null);

  const set = <K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (key in errors) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (form.name.trim().length < 2) next.name = 'Please tell us your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) next.email = 'Enter a valid work email address.';
    if (form.org.trim().length < 2) next.org = 'Enter your organisation or community name.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const data: FormData = {
      name: form.name.trim(),
      email: form.email.trim(),
      org: form.org.trim(),
      useCase: form.useCase,
      volume: form.volume,
    };
    try {
      window.localStorage.setItem('veridox_signup', JSON.stringify(data));
    } catch {
      /* storage unavailable — ignore */
    }
    setSubmitted(data);
  };

  const firstName = submitted ? submitted.name.split(' ')[0] : '';

  return (
    <section className="relative overflow-hidden bg-ink-950 pb-20 pt-28 text-cream-50 sm:pb-24 sm:pt-36">
      <div className="pointer-events-none absolute inset-0 bg-grid-dark [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,black_35%,transparent_100%)]" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[880px] -translate-x-1/2 rounded-full bg-gold-500/[0.15] blur-[150px]" />
      <div className="pointer-events-none absolute -bottom-24 -right-20 opacity-[0.05]">
        <OwlEyes className="h-[360px] w-[560px]" />
      </div>

      <Container className="relative">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_0.95fr] lg:gap-16">
          {/* pitch */}
          <div>
            <Eyebrow tone="dark">Get started free</Eyebrow>
            <h1 className="mt-5 font-display text-[2.6rem] leading-[1.02] tracking-[-0.01em] sm:text-5xl lg:text-[3.6rem]">
              Join 40+ teams issuing <span className="text-gradient-gold italic">verifiable</span> certificates.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-cream-100/65 sm:text-lg">
              Set up your workspace in minutes. Your first 50 certificates are on us — complete with QR verification,
              IPFS anchoring and a verification page that never expires.
            </p>

            <ul className="mt-7 space-y-3">
              {PERKS.map((p) => (
                <li key={p} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-400 text-ink-950">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  <span className="text-[15px] leading-relaxed text-cream-100/80">{p}</span>
                </li>
              ))}
            </ul>

            <figure className="mt-9 max-w-lg rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur">
              <blockquote className="font-display text-xl leading-snug text-cream-50">
                “Issued 1,200 certificates across three cohorts. QR verification immediately stopped duplicate claims.
                Process took 3 hours total.”
              </blockquote>
              <figcaption className="mt-4 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-400 text-xs font-extrabold text-ink-950">
                  PS
                </span>
                <div>
                  <p className="text-sm font-bold text-cream-50">Priya Sharma</p>
                  <p className="text-xs text-cream-100/50">Founder, TechBootcamp India</p>
                </div>
              </figcaption>
            </figure>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.16em] text-cream-100/40">
              <span className="inline-flex items-center gap-2">
                <BadgeCheck className="h-3.5 w-3.5 text-gold-400" /> 200K+ issued
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-gold-400" /> 99.9% uptime
              </span>
              <span className="inline-flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-gold-400" /> 4.9/5 rating
              </span>
            </div>
          </div>

          {/* form card */}
          <div className="rounded-[30px] bg-cream-50 p-6 text-ink-900 shadow-[0_50px_120px_-30px_rgba(0,0,0,0.8)] sm:p-8">
            {submitted ? (
              <div className="py-4 text-center">
                <motion.span
                  initial={{ scale: 0, rotate: -25 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 16 }}
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-verify-500 text-white shadow-[0_16px_36px_-12px_rgba(22,163,106,0.7)]"
                >
                  <Check className="h-8 w-8" strokeWidth={3} />
                </motion.span>
                <h2 className="mt-6 font-display text-[2.2rem] leading-[1.05] text-ink-900">
                  Welcome to the flock, <span className="italic text-gold-600">{firstName}</span>!
                </h2>
                <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-ink-900/60">
                  Your workspace for <strong className="text-ink-900">{submitted.org}</strong> is ready with{' '}
                  <strong className="text-ink-900">50 free credits</strong>. We&apos;ve sent a magic link to{' '}
                  <strong className="text-ink-900">{submitted.email}</strong> — or skip the inbox and start creating
                  right now.
                </p>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
                  <ButtonLink to="/studio" withArrow>
                    Open Certificate Studio
                  </ButtonLink>
                  <ButtonLink to="/verify" variant="outline-light">
                    Verify a sample
                  </ButtonLink>
                </div>
                <p className="mt-6 font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-900/35">
                  Demo signup · nothing leaves your browser
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.18em] text-gold-700">
                      Create your workspace
                    </p>
                    <h2 className="mt-2 font-display text-[2rem] leading-none text-ink-900">Start free</h2>
                  </div>
                  <span className="rounded-full border border-ink-900/10 bg-white px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink-900/55">
                    50 credits included
                  </span>
                </div>

                <form onSubmit={submit} noValidate className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="reg-name" className="field-label">
                      Full name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      value={form.name}
                      onChange={(e) => set('name', e.target.value)}
                      placeholder="Priya Sharma"
                      autoComplete="name"
                      aria-invalid={!!errors.name}
                      className={`field ${errors.name ? 'field-error' : ''}`}
                    />
                    {errors.name ? <p className="mt-1.5 text-xs font-medium text-berry-600">{errors.name}</p> : null}
                  </div>

                  <div>
                    <label htmlFor="reg-email" className="field-label">
                      Work email
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => set('email', e.target.value)}
                      placeholder="priya@techbootcamp.in"
                      autoComplete="email"
                      aria-invalid={!!errors.email}
                      className={`field ${errors.email ? 'field-error' : ''}`}
                    />
                    {errors.email ? <p className="mt-1.5 text-xs font-medium text-berry-600">{errors.email}</p> : null}
                  </div>

                  <div>
                    <label htmlFor="reg-org" className="field-label">
                      Organisation
                    </label>
                    <input
                      id="reg-org"
                      type="text"
                      value={form.org}
                      onChange={(e) => set('org', e.target.value)}
                      placeholder="TechBootcamp India"
                      autoComplete="organization"
                      aria-invalid={!!errors.org}
                      className={`field ${errors.org ? 'field-error' : ''}`}
                    />
                    {errors.org ? <p className="mt-1.5 text-xs font-medium text-berry-600">{errors.org}</p> : null}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="reg-usecase" className="field-label">
                        What will you issue?
                      </label>
                      <div className="relative">
                        <select
                          id="reg-usecase"
                          value={form.useCase}
                          onChange={(e) => set('useCase', e.target.value)}
                          className="field appearance-none pr-10"
                        >
                          {USE_CASES.map((u) => (
                            <option key={u}>{u}</option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-900/45" />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="reg-volume" className="field-label">
                        Certificates per month
                      </label>
                      <div className="relative">
                        <select
                          id="reg-volume"
                          value={form.volume}
                          onChange={(e) => set('volume', e.target.value)}
                          className="field appearance-none pr-10"
                        >
                          {VOLUMES.map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-900/45" />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="group inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-ink-900 text-[15px] font-semibold text-cream-50 shadow-[0_16px_36px_-14px_rgba(7,12,26,0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-ink-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2"
                  >
                    Create my free workspace
                  </button>
                  <p className="text-center text-xs leading-relaxed text-ink-900/45">
                    Free plan forever · No credit card required · Setup in 5 minutes
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
