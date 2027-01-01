import { useState, type FormEvent } from 'react';
import { Check, Globe, Mail, MapPin } from 'lucide-react';
import { Button, Container, Eyebrow, Reveal } from '../components/ui';

export function Contact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [org, setOrg] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please include a brief message (at least 10 characters).');
      return;
    }
    setError(null);
    setSubmitted(true);
  };

  return (
    <>
      <section className="relative overflow-hidden bg-ink-900 pb-28 pt-32 text-cream-50 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 bg-grid-dark [mask-image:radial-gradient(ellipse_70%_65%_at_50%_0%,black_35%,transparent_100%)]" />
        <div className="pointer-events-none absolute -top-48 left-1/2 h-[540px] w-[900px] -translate-x-1/2 rounded-full bg-gold-500/[0.16] blur-[150px]" />
        <Container className="relative text-center">
          <Eyebrow tone="dark" className="justify-center">
            Contact VeridOxx by Eleccio
          </Eyebrow>
          <h1 className="mx-auto mt-5 max-w-3xl font-display text-[2.7rem] leading-[1.02] tracking-[-0.01em] sm:text-5xl lg:text-[3.9rem]">
            Talk with the <span className="text-gradient-gold italic">Eleccio team</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-cream-100/65 sm:text-lg">
            Questions about bulk certificate generation, security reviews, institutional onboarding, or API access?
            Reach out to Eleccio directly and we will respond promptly.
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

      <section className="relative bg-cream-50 pb-24 sm:pb-28">
        <Container>
          <div className="-mt-14 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
            <Reveal>
              <div className="space-y-4">
                <div className="rounded-[24px] border border-ink-900/10 bg-white p-6 shadow-card">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-900 text-gold-300">
                    <Mail className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-extrabold text-ink-900">Email</h2>
                  <p className="mt-1 text-sm text-ink-900/60">Official email for product, onboarding, security, and general inquiries.</p>
                  <a href="mailto:info@eleccio.in" className="mt-3 inline-block font-mono text-sm font-semibold text-gold-700 hover:underline">
                    info@eleccio.in
                  </a>
                </div>
                <div className="rounded-[24px] border border-ink-900/10 bg-white p-6 shadow-card">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-900 text-gold-300">
                    <Globe className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-extrabold text-ink-900">Website</h2>
                  <p className="mt-1 text-sm text-ink-900/60">Learn more about Eleccio, events, and our builder ecosystem.</p>
                  <a
                    href="https://www.eleccio.in/"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block font-mono text-sm font-semibold text-gold-700 hover:underline"
                  >
                    www.eleccio.in ↗
                  </a>
                </div>
                <div className="rounded-[24px] border border-ink-900/10 bg-white p-6 shadow-card">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-900 text-gold-300">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-extrabold text-ink-900">Registered Office</h2>
                  <p className="mt-1 text-sm font-semibold text-ink-900/80">Eleccio Tech LLP</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-900/60">
                    Plot No. 206, Private Flat No. 214, First Floor, Ishwar Apartments, Dwarka, New Delhi — 110078, India
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="rounded-[28px] border border-ink-900/10 bg-white p-6 shadow-lift sm:p-8">
                {submitted ? (
                  <div className="py-10 text-center">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-verify-500 text-white">
                      <Check className="h-7 w-7" strokeWidth={3} />
                    </span>
                    <h2 className="mt-5 font-display text-3xl text-ink-900">Message captured</h2>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-900/60">
                      Thanks, {name}. Email delivery is pending SMTP/Resend configuration on this server, so your
                      inquiry has not been transmitted externally yet. You can also write directly to{' '}
                      <a href="mailto:info@eleccio.in" className="font-semibold text-gold-700 underline">
                        info@eleccio.in
                      </a>
                      .
                    </p>
                    <Button
                      variant="outline-light"
                      size="sm"
                      className="mt-6"
                      onClick={() => {
                        setSubmitted(false);
                        setName('');
                        setEmail('');
                        setOrg('');
                        setMessage('');
                      }}
                    >
                      Send another message
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    <div>
                      <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.18em] text-gold-700">
                        Send an inquiry
                      </p>
                      <h2 className="mt-1.5 font-display text-3xl text-ink-900">How can we help?</h2>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="contact-name" className="field-label">Full name</label>
                        <input
                          id="contact-name"
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Ananya Rao"
                          className="field"
                        />
                      </div>
                      <div>
                        <label htmlFor="contact-email" className="field-label">Work email</label>
                        <input
                          id="contact-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="ananya@college.edu"
                          className="field"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="contact-org" className="field-label">Organization (optional)</label>
                      <input
                        id="contact-org"
                        type="text"
                        value={org}
                        onChange={(e) => setOrg(e.target.value)}
                        placeholder="National Institute of Technology"
                        className="field"
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-msg" className="field-label">Message</label>
                      <textarea
                        id="contact-msg"
                        rows={5}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Tell us about your event scale, certificate workflow, or questions..."
                        className="field resize-y"
                      />
                    </div>

                    {error ? <p className="text-sm font-medium text-berry-600">{error}</p> : null}

                    <Button type="submit" size="lg" withArrow className="w-full sm:w-auto">
                      Send message
                    </Button>
                  </form>
                )}
              </div>
            </Reveal>
          </div>
        </Container>
      </section>
    </>
  );
}
