import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { ApiError } from '../lib/api';
import { Button, Container, Eyebrow } from '../components/ui';
import { OwlEyes } from '../components/Logo';

const HIGHLIGHTS = [
  'Multi-organization workspace with Owner, Admin, Editor & Viewer roles',
  'CSV & XLSX participant imports with validation and error reports',
  'Upload PDF/PNG/JPG templates or design in the visual Studio',
  'Background generation jobs, QR verification, revocation & reissue',
];

export function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [orgName, setOrgName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await signup({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        organization_name: orgName.trim(),
      });
      navigate('/app');
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="relative overflow-hidden bg-ink-950 pb-20 pt-28 text-cream-50 sm:pb-24 sm:pt-36">
      <div className="pointer-events-none absolute inset-0 bg-grid-dark [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,black_35%,transparent_100%)]" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[880px] -translate-x-1/2 rounded-full bg-gold-500/[0.15] blur-[150px]" />
      <div className="pointer-events-none absolute -bottom-24 -right-20 opacity-[0.05]">
        <OwlEyes className="h-[360px] w-[560px]" />
      </div>

      <Container className="relative">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_0.95fr] lg:gap-16">
          <div>
            <Eyebrow tone="dark">Create your organization</Eyebrow>
            <h1 className="mt-5 font-display text-[2.6rem] leading-[1.02] tracking-[-0.01em] sm:text-5xl lg:text-[3.6rem]">
              Certificate Automation. <span className="text-gradient-gold italic">Simplified.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-cream-100/65 sm:text-lg">
              Set up your organization workspace, import participants, publish versioned templates, and issue
              verifiable certificates with background processing.
            </p>
            <ul className="mt-7 space-y-3">
              {HIGHLIGHTS.map((p) => (
                <li key={p} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-400 text-ink-950">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  <span className="text-[15px] leading-relaxed text-cream-100/80">{p}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[30px] bg-cream-50 p-6 text-ink-900 shadow-lift sm:p-8">
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.18em] text-gold-700">
              New workspace
            </p>
            <h2 className="mt-2 font-display text-[2rem] leading-none text-ink-900">Create account</h2>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="su-name" className="field-label">Full name</label>
                <input
                  id="su-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Priya Sharma"
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="su-email" className="field-label">Work email</label>
                <input
                  id="su-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya@college.edu"
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="su-org" className="field-label">Organization name</label>
                <input
                  id="su-org"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="Meridian Institute"
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="su-pw" className="field-label">Password</label>
                <input
                  id="su-pw"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="field"
                />
              </div>

              {error ? (
                <p className="rounded-xl border border-berry-500/30 bg-berry-500/10 px-3.5 py-2.5 text-sm font-medium text-berry-600">
                  {error}
                </p>
              ) : null}

              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {submitting ? 'Creating workspace…' : 'Create workspace'}
              </Button>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-ink-900/10 pt-5 text-xs text-ink-900/60">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-verify-600" /> Password hashed with scrypt
              </span>
              <Link to="/login" className="font-bold text-ink-900 underline decoration-gold-500 underline-offset-4">
                Already have an account?
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
