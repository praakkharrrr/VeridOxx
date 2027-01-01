import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { ApiError } from '../lib/api';
import { Button, Container, Eyebrow } from '../components/ui';
import { OwlEyes } from '../components/Logo';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/app');
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Could not sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="relative flex min-h-screen items-center overflow-hidden bg-ink-950 pb-20 pt-28 text-cream-50">
      <div className="pointer-events-none absolute inset-0 bg-grid-dark [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,black_35%,transparent_100%)]" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[880px] -translate-x-1/2 rounded-full bg-gold-500/[0.15] blur-[150px]" />
      <div className="pointer-events-none absolute -bottom-24 -right-20 opacity-[0.05]">
        <OwlEyes className="h-[360px] w-[560px]" />
      </div>

      <Container className="relative max-w-md">
        <div className="rounded-[30px] bg-cream-50 p-7 text-ink-900 shadow-lift sm:p-9">
          <a href="https://www.eleccio.in/" target="_blank" rel="noreferrer" className="mb-4 inline-flex items-center">
            <img src="/veridoxx-by-eleccio-dark.png" alt="VeridOxx by Eleccio" className="h-14 w-auto object-contain" />
          </a>
          <Eyebrow>Welcome back</Eyebrow>
          <h1 className="mt-3 font-display text-4xl leading-none text-ink-900">Sign in to VeridOxx</h1>
          <p className="mt-2 text-sm text-ink-900/60">Manage events, templates, imports, and certificates.</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="field-label">Work email</label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@organization.org"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="field-label">Password</label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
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
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-ink-900/10 pt-5 text-xs text-ink-900/60">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-verify-600" /> Secure session
            </span>
            <Link to="/signup" className="font-bold text-ink-900 underline decoration-gold-500 underline-offset-4">
              Create an account
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
