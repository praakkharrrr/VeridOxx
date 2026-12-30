import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  Building2,
  Check,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Container, Eyebrow } from '../components/ui';

interface Plan {
  id: string;
  name: string;
  price_inr: number;
  credits: number;
  price_per_cert: string;
  admin_seats: number;
  admin_access: boolean;
  popular?: boolean;
  tagline: string;
  features: string[];
}

interface BillingOrder {
  id: string;
  plan_name: string;
  credits_added: number;
  amount_inr: number;
  gst_inr: number;
  total_inr: number;
  payment_method: string;
  provider: string;
  provider_payment_id: string;
  status: string;
  created_at: string;
}

interface BillingStatus {
  plan_tier: string;
  credits_balance: number;
  total_credits_purchased: number;
  admin_access_unlocked: boolean;
  seat_limit: number;
  member_count: number;
  razorpay_configured: boolean;
  orders: BillingOrder[];
}

export function Pricing({ embedded = false }: { embedded?: boolean }) {
  const { user, org, refresh } = useAuth();
  const navigate = useNavigate();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  const [checkoutPlan, setCheckoutPlan] = useState<Plan | null>(null);
  const [method, setMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [upiId, setUpiId] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [paySuccess, setPaySuccess] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const pRes = await apiRequest<{ plans: Plan[]; razorpay_configured: boolean }>('/api/billing/plans');
      setPlans(pRes.plans);
      setRazorpayConfigured(pRes.razorpay_configured);
      if (user) {
        const sRes = await apiRequest<BillingStatus>('/api/billing/status').catch(() => null);
        setStatus(sRes);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, org?.id]);

  const openCheckout = (plan: Plan) => {
    if (plan.price_inr === 0) {
      navigate(user ? '/app/studio' : '/signup');
      return;
    }
    if (!user) {
      navigate('/login');
      return;
    }
    setPayError(null);
    setPaySuccess(null);
    setCheckoutPlan(plan);
  };

  const confirmPayment = async () => {
    if (!checkoutPlan) return;
    setPayError(null);
    setPaying(true);
    try {
      const res = await apiRequest<{
        credits_added: number;
        credits_balance: number;
        total_inr: number;
        note: string;
        seat_limit: number;
      }>('/api/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({
          plan_id: checkoutPlan.id,
          payment_method: method,
          upi_id: method === 'upi' ? upiId.trim() || undefined : undefined,
        }),
      });
      setPaySuccess(
        `Payment successful (₹${res.total_inr.toLocaleString('en-IN')}). Added ${res.credits_added.toLocaleString('en-IN')} credits — balance is now ${res.credits_balance.toLocaleString('en-IN')}. Admin access unlocked (${res.seat_limit >= 999 ? 'Unlimited' : res.seat_limit} seats).`,
      );
      setCheckoutPlan(null);
      await refresh();
      await loadData();
    } catch (err) {
      setPayError(err instanceof ApiError ? err.detail : 'Payment failed. Please try again.');
    } finally {
      setPaying(false);
    }
  };

  const gst = checkoutPlan ? Math.round(checkoutPlan.price_inr * 0.18) : 0;
  const totalInr = checkoutPlan ? checkoutPlan.price_inr + gst : 0;

  const content = (
    <div className={embedded ? 'mx-auto max-w-6xl space-y-6' : 'pb-24'}>
      {embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-gold-700">
              Indian Pricing (INR · ₹)
            </p>
            <h1 className="mt-1 font-display text-4xl text-ink-900">Credits &amp; Billing</h1>
          </div>
          {status ? (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-ink-900/10 bg-white px-5 py-3 shadow-card">
              <div>
                <p className="font-mono text-[10px] uppercase text-ink-900/45">Credits Balance</p>
                <p className="text-2xl font-extrabold text-ink-900">{status.credits_balance.toLocaleString('en-IN')}</p>
              </div>
              <span className="h-8 w-px bg-ink-900/10" />
              <div>
                <p className="font-mono text-[10px] uppercase text-ink-900/45">Plan &amp; Admin</p>
                <p className="text-sm font-bold capitalize text-gold-700">
                  {status.plan_tier} · {status.admin_access_unlocked ? `${status.seat_limit >= 999 ? 'Unlimited' : status.seat_limit} Seats` : 'Single User'}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {paySuccess ? (
        <div className="mx-auto mb-6 max-w-6xl rounded-2xl border border-verify-500/30 bg-verify-100/60 px-5 py-4 text-sm font-semibold text-verify-700">
          <div className="flex items-center gap-2">
            <BadgeCheck className="h-5 w-5 shrink-0" />
            <span>{paySuccess}</span>
          </div>
        </div>
      ) : null}

      {!razorpayConfigured ? (
        <div className={`${embedded ? '' : 'mx-auto max-w-6xl px-4 sm:px-6'} mb-6`}>
          <div className="rounded-2xl border border-gold-500/30 bg-gold-100/50 px-4 py-3 text-xs text-ink-900/80">
            <strong>Indian Payment Methods Ready (UPI · Cards · NetBanking):</strong> Live Razorpay keys are not set in{' '}
            <code className="font-mono">.env</code> yet, so checkout runs in <strong>Sandbox Mode</strong> for instant
            credit testing. Add <code className="font-mono">RAZORPAY_KEY_ID</code> &amp;{' '}
            <code className="font-mono">RAZORPAY_KEY_SECRET</code> for live INR transactions.
          </div>
        </div>
      ) : null}

      {/* Highlight banner: Verification always free */}
      <div className={`${embedded ? '' : 'mx-auto max-w-6xl px-4 sm:px-6'} mb-8`}>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-verify-500/25 bg-white px-5 py-4 shadow-card">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-verify-100 text-verify-700">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-ink-900">
                Verification is 100% FREE forever for students &amp; public users
              </p>
              <p className="text-xs text-ink-900/60">
                No login and no credits ever deducted for scanning QR codes or verifying certificate IDs.
              </p>
            </div>
          </div>
          <Link
            to="/verify"
            className="rounded-full bg-ink-900 px-4 py-2 text-xs font-bold text-cream-50 hover:bg-ink-800"
          >
            Open Free Verifier ↗
          </Link>
        </div>
      </div>

      {/* Pricing Grid */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-7 w-7 animate-spin text-gold-600" />
        </div>
      ) : (
        <div className={`${embedded ? '' : 'mx-auto max-w-6xl px-4 sm:px-6'} grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5`}>
          {plans.map((p) => {
            const isCurrent = status?.plan_tier === p.id;
            return (
              <div
                key={p.id}
                className={`relative flex flex-col rounded-[24px] border p-5 transition ${
                  p.popular
                    ? 'border-gold-400 bg-ink-950 text-cream-50 shadow-lift'
                    : 'border-ink-900/10 bg-white text-ink-900 shadow-card'
                }`}
              >
                {p.popular ? (
                  <span className="mb-3 inline-flex w-fit items-center gap-1 rounded-full bg-gold-400 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-ink-950">
                    <Sparkles className="h-3 w-3" /> Popular
                  </span>
                ) : null}

                <h3 className="text-lg font-extrabold">{p.name}</h3>
                <p className={`mt-1 text-xs ${p.popular ? 'text-cream-100/65' : 'text-ink-900/55'}`}>
                  {p.tagline}
                </p>

                <div className="mt-5">
                  <div className="flex items-baseline gap-1">
                    <span className="font-display text-4xl leading-none">
                      ₹{p.price_inr.toLocaleString('en-IN')}
                    </span>
                    {p.price_inr > 0 ? (
                      <span className={`text-[11px] ${p.popular ? 'text-cream-100/55' : 'text-ink-900/45'}`}>
                        + GST
                      </span>
                    ) : null}
                  </div>
                  <p className={`mt-1.5 font-mono text-[11px] font-semibold ${p.popular ? 'text-gold-300' : 'text-gold-700'}`}>
                    {p.credits.toLocaleString('en-IN')} credits · {p.price_per_cert}/cert
                  </p>
                </div>

                <div className={`my-4 h-px ${p.popular ? 'bg-white/10' : 'bg-ink-900/10'}`} />

                <ul className="flex-1 space-y-2.5 text-xs">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${p.popular ? 'text-gold-400' : 'text-verify-600'}`}
                        strokeWidth={3}
                      />
                      <span className={p.popular ? 'text-cream-100/80' : 'text-ink-900/75'}>{f}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => openCheckout(p)}
                  className={`mt-6 w-full rounded-full px-4 py-2.5 text-xs font-bold transition ${
                    p.popular
                      ? 'bg-gold-400 text-ink-950 hover:bg-gold-300'
                      : 'bg-ink-900 text-cream-50 hover:bg-ink-800'
                  }`}
                >
                  {p.price_inr === 0
                    ? user
                      ? 'Open Free Studio'
                      : 'Start Free (5 Certs)'
                    : isCurrent
                      ? 'Buy More Credits'
                      : `Buy ${p.credits.toLocaleString('en-IN')} Credits`}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Payment History inside workspace */}
      {embedded && status && status.orders.length > 0 ? (
        <div className="rounded-[24px] border border-ink-900/10 bg-white p-6 shadow-card">
          <h2 className="text-base font-extrabold text-ink-900">Payment &amp; Credit History</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-ink-900/10 font-mono text-[10px] uppercase text-ink-900/45">
                <tr>
                  <th className="pb-2.5">Date</th>
                  <th className="pb-2.5">Pack</th>
                  <th className="pb-2.5">Credits</th>
                  <th className="pb-2.5">Method</th>
                  <th className="pb-2.5">Total (incl. GST)</th>
                  <th className="pb-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-900/[0.06]">
                {status.orders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 font-mono text-ink-900/60">
                      {new Date(o.created_at).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3 font-bold">{o.plan_name}</td>
                    <td className="py-3 font-mono text-verify-700">+{o.credits_added.toLocaleString('en-IN')}</td>
                    <td className="py-3 uppercase font-mono">{o.payment_method}</td>
                    <td className="py-3 font-mono font-bold">₹{o.total_inr.toLocaleString('en-IN')}</td>
                    <td className="py-3">
                      <span className="rounded-full bg-verify-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-verify-700">
                        {o.status} ({o.provider})
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* Checkout Modal */}
      {checkoutPlan ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[28px] bg-white p-6 text-ink-900 shadow-lift">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-gold-700">Secure INR Checkout</p>
                <h2 className="mt-1 font-display text-3xl text-ink-900">{checkoutPlan.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="rounded-full p-1.5 hover:bg-cream-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl bg-cream-50 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-900/65">{checkoutPlan.credits.toLocaleString('en-IN')} Certificate Credits</span>
                <span className="font-mono font-bold">₹{checkoutPlan.price_inr.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-xs text-ink-900/60">
                <span>GST (18%)</span>
                <span className="font-mono">₹{gst.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between border-t border-ink-900/10 pt-2 font-extrabold">
                <span>Total Payable</span>
                <span className="font-mono text-lg">₹{totalInr.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="mt-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-900/50">
                Select Payment Method
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[
                  { id: 'upi', label: 'UPI', icon: Smartphone },
                  { id: 'card', label: 'Card', icon: CreditCard },
                  { id: 'netbanking', label: 'NetBank', icon: Building2 },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id as 'upi' | 'card' | 'netbanking')}
                    className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs font-bold transition ${
                      method === m.id
                        ? 'border-ink-900 bg-ink-900 text-cream-50'
                        : 'border-ink-900/10 bg-white text-ink-900/70 hover:bg-cream-50'
                    }`}
                  >
                    <m.icon className="h-4 w-4" />
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {method === 'upi' ? (
              <div className="mt-4">
                <label className="field-label">UPI ID (Optional in Sandbox)</label>
                <input
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okicici / name@ybl"
                  className="field py-2.5 text-sm"
                />
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-cream-50 p-3 text-xs text-ink-900/60">
                {razorpayConfigured
                  ? 'You will be redirected to Razorpay secure checkout.'
                  : 'Sandbox mode: click Pay below to simulate instant credit top-up and unlock admin access.'}
              </p>
            )}

            {payError ? (
              <p className="mt-3 rounded-xl bg-berry-500/10 px-3 py-2 text-xs font-semibold text-berry-600">
                {payError}
              </p>
            ) : null}

            <button
              type="button"
              disabled={paying}
              onClick={confirmPayment}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold-400 py-3 text-sm font-extrabold text-ink-950 hover:bg-gold-300 disabled:opacity-50"
            >
              {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {paying ? 'Processing…' : `Pay ₹${totalInr.toLocaleString('en-IN')}`}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );

  if (embedded) return content;

  return (
    <>
      <section className="relative overflow-hidden bg-ink-900 pb-24 pt-32 text-cream-50 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 bg-grid-dark [mask-image:radial-gradient(ellipse_70%_65%_at_50%_0%,black_35%,transparent_100%)]" />
        <div className="pointer-events-none absolute -top-48 left-1/2 h-[540px] w-[900px] -translate-x-1/2 rounded-full bg-gold-500/[0.16] blur-[150px]" />
        <Container className="relative text-center">
          <Eyebrow tone="dark" className="justify-center">
            Indian Pricing System · INR (₹)
          </Eyebrow>
          <h1 className="mx-auto mt-5 max-w-3xl font-display text-[2.7rem] leading-[1.02] tracking-[-0.01em] sm:text-5xl lg:text-[3.9rem]">
            Start free with <span className="text-gradient-gold italic">5 certificates</span>. Scale as you grow.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-cream-100/65 sm:text-lg">
            Pay only for certificate credits with UPI, Cards, or NetBanking. Credits never expire, unlock team Admin
            access based on your pack, and verification stays free forever for students &amp; public users.
          </p>
        </Container>
      </section>
      <section className="relative -mt-10 bg-cream-50 pt-10">{content}</section>
    </>
  );
}
