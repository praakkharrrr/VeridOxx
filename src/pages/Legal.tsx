import { Container, Eyebrow } from '../components/ui';

const SECTIONS: { id: string; title: string; body: string[] }[] = [
  {
    id: 'privacy',
    title: 'Privacy policy',
    body: [
      'VeridOxx by Eleccio (“we”) processes only the data required to issue, deliver, and verify certificates: organizer account details, participant records uploaded by organizations, and verification access logs.',
      'We never sell personal data. Organizations retain full control over their participant records and can configure which fields are publicly visible on the verification page.',
      'QR codes contain opaque verification URLs — never raw private participant information. Verification tokens are stored as cryptographic hashes where applicable.',
      'Before production launch in India, review applicable Digital Personal Data Protection (DPDP) Act obligations including notice, consent, retention, and grievance redressal. This template is not a legal compliance certification.',
    ],
  },
  {
    id: 'terms',
    title: 'Terms of service',
    body: [
      'By creating an organization workspace on VeridOxx you agree to use the platform only for lawful credential issuance and that participant data was collected with appropriate authorization.',
      'Verification of any VeridOxx certificate relies on the live backend database status (Valid, Revoked, Expired, Suspended, or Not Found) at the time of checking.',
      'Authorized organization members (Owner, Admin, or Editor) may revoke or reissue certificates. All state changes are recorded in the organization audit log.',
    ],
  },
  {
    id: 'security',
    title: 'Security overview',
    body: [
      'VeridOxx enforces backend RBAC permissions, strict organization-level tenant isolation, password hashing, HTTP-only session cookies, CSRF protection, rate limiting, and file type/size checks on uploads.',
      'All secrets are stored in environment variables. Integrations lacking credentials (such as Resend/SES email delivery) are marked pending rather than simulated.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact',
    body: [
      'Questions about these policies or security reviews can be sent to info@eleccio.in or via our contact page.',
    ],
  },
];

export function Legal() {
  return (
    <>
      <section className="relative overflow-hidden bg-ink-900 pb-20 pt-32 text-cream-50 sm:pb-24 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 bg-grid-dark [mask-image:radial-gradient(ellipse_70%_65%_at_50%_0%,black_35%,transparent_100%)]" />
        <div className="pointer-events-none absolute -top-48 left-1/2 h-[480px] w-[820px] -translate-x-1/2 rounded-full bg-gold-500/[0.14] blur-[150px]" />

        <Container className="relative">
          <Eyebrow tone="dark">Legal &amp; privacy</Eyebrow>
          <h1 className="mt-5 max-w-3xl font-display text-[2.6rem] leading-[1.02] tracking-[-0.01em] sm:text-5xl">
            The fine print, <span className="text-gradient-gold italic">in plain English</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-cream-100/65">
            Last updated 29 December 2026. These policies apply to every VeridOxx by{' '}
            <a
              href="https://www.eleccio.in/"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-gold-300 underline decoration-gold-400/50 underline-offset-4 hover:text-gold-200"
            >
              Eleccio
            </a>{' '}
            organization, certificate, and verification request.
          </p>
        </Container>
      </section>

      <section className="relative bg-cream-50 py-16 sm:py-20">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[240px_1fr] lg:gap-16">
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.18em] text-ink-900/45">On this page</p>
              <ul className="mt-4 space-y-2.5">
                {SECTIONS.map((s) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="text-[15px] font-semibold text-ink-900/65 transition hover:text-gold-700"
                    >
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="mt-6 rounded-2xl border border-ink-900/10 bg-white p-5 shadow-card">
                <p className="text-sm font-extrabold text-ink-900">Questions?</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-900/55">
                  Write to us for security documentation or data processing inquiries.
                </p>
                <a
                  href="mailto:info@eleccio.in"
                  className="mt-3 inline-flex text-[13px] font-bold text-gold-700 underline decoration-gold-500/50 underline-offset-4 transition hover:text-ink-900"
                >
                  info@eleccio.in
                </a>
              </div>
            </aside>

            <div className="max-w-3xl space-y-12">
              {SECTIONS.map((s) => (
                <article key={s.id} id={s.id} className="scroll-mt-28">
                  <h2 className="font-display text-[2rem] leading-none text-ink-900 sm:text-[2.3rem]">{s.title}</h2>
                  <div className="mt-4 space-y-4 text-[15.5px] leading-relaxed text-ink-900/65">
                    {s.body.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
