import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Github, Instagram, Linkedin } from 'lucide-react';
import { Container } from './ui';

interface FooterLink {
  label: string;
  to?: string;
  href?: string;
}

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Product',
    links: [
      { label: 'Platform features', to: '/#features' },
      { label: 'How it works', to: '/#how-it-works' },
      { label: 'Certificate Studio', to: '/app/studio' },
      { label: 'Pricing (INR)', to: '/pricing' },
      { label: 'Verify a certificate', to: '/verify' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About VeridOxx', to: '/about' },
      { label: 'Eleccio ↗', href: 'https://www.eleccio.in/' },
      { label: 'Create account', to: '/signup' },
      { label: 'Log in', to: '/login' },
      { label: 'Contact us', to: '/contact' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Security', to: '/#security' },
      { label: 'Use cases', to: '/#use-cases' },
      { label: 'FAQ', to: '/#faq' },
      { label: 'Legal & privacy', to: '/legal' },
    ],
  },
];

const SOCIALS = [
  { label: 'Eleccio on Instagram', href: 'https://www.instagram.com/eleccio.in/', icon: Instagram },
  { label: 'Eleccio on LinkedIn', href: 'https://www.linkedin.com/company/eleccio.in/home/', icon: Linkedin },
  { label: 'VeridOxx on GitHub', href: 'https://github.com/praakkharrrr/VeridOxx', icon: Github },
];

export function Footer() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'error' | 'done'>('idle');

  const subscribe = (e: FormEvent) => {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
    if (!ok) {
      setState('error');
      return;
    }
    setState('done');
  };

  return (
    <footer className="relative overflow-hidden bg-ink-950 text-cream-50">
      <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[720px] -translate-x-1/2 rounded-full bg-gold-500/10 blur-[120px]" />

      <Container className="relative pt-16 sm:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.35fr_1fr_1fr_1fr]">
          {/* brand */}
          <div className="max-w-sm">
            <div className="flex flex-col items-start gap-4">
              <a
                href="https://www.eleccio.in/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center transition opacity-95 hover:opacity-100"
                aria-label="VeridOxx by Eleccio"
              >
                <img
                  src="/veridoxx-by-eleccio-light.png"
                  alt="VeridOxx by Eleccio"
                  className="h-24 w-auto object-contain"
                />
              </a>
            </div>
            <p className="mt-5 text-[15px] leading-relaxed text-cream-100/60">
              VeridOxx by Eleccio — Certificate Automation. Simplified. Bulk generation, dynamic studio templates, QR verification, and email
              delivery — built for colleges, hackathons, and event organizers.
            </p>

            <form onSubmit={subscribe} className="mt-6" noValidate>
              <label htmlFor="footer-email" className="font-mono text-[10.5px] font-medium uppercase tracking-[0.18em] text-cream-100/45">
                Product updates, once a month
              </label>
              <div className="mt-2.5 flex max-w-sm items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] p-1.5 pl-4 transition focus-within:border-gold-400/60">
                <input
                  id="footer-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (state !== 'idle') setState('idle');
                  }}
                  placeholder="you@organisation.org"
                  className="h-9 w-full min-w-0 bg-transparent text-sm font-medium text-cream-50 placeholder:text-cream-100/35 focus:outline-none"
                  aria-invalid={state === 'error'}
                />
                <button
                  type="submit"
                  aria-label="Subscribe to product updates"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-400 text-ink-950 transition hover:bg-gold-300"
                >
                  {state === 'done' ? <Check className="h-4 w-4" strokeWidth={3} /> : <ArrowRight className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-2 min-h-[18px] text-xs" aria-live="polite">
                {state === 'error' ? (
                  <span className="text-berry-400">Please enter a valid email address.</span>
                ) : state === 'done' ? (
                  <span className="text-verify-400">You’re on the list — see you in your inbox.</span>
                ) : null}
              </p>
            </form>

            <div className="mt-4 flex gap-2">
              {SOCIALS.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 text-cream-100/65 transition hover:-translate-y-0.5 hover:border-gold-400/60 hover:text-gold-300"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {/* link columns */}
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-gold-300/80">
                {col.title}
              </h3>
              <ul className="mt-5 space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.to ? (
                      <Link
                        to={link.to}
                        className="text-[15px] text-cream-100/65 transition hover:text-cream-50 hover:underline hover:decoration-gold-400/70 hover:underline-offset-4"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        className="text-[15px] text-cream-100/65 transition hover:text-cream-50 hover:underline hover:decoration-gold-400/70 hover:underline-offset-4"
                      >
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/[0.08] py-6 text-[13px] text-cream-100/45 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © 2026 VeridOxx by{' '}
            <a
              href="https://www.eleccio.in/"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-cream-100/75 underline decoration-gold-400/50 underline-offset-4 transition hover:text-gold-300"
            >
              Eleccio
            </a>
            . All rights reserved.
          </p>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em]">Issue · Verify · Trust</p>
        </div>

        {/* the very small sign-off */}
        <p className="pb-6 text-center text-[10px] font-medium tracking-[0.14em] text-cream-100/30">
          Certificate Automation. Simplified.
        </p>
      </Container>
    </footer>
  );
}
