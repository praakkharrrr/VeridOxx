import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { BadgeCheck, Check, FileSpreadsheet, Loader2, RotateCcw, ScanLine } from 'lucide-react';
import { CERT_THEMES, SAMPLE_CERTS, THEME_LIST, formatCertDate, type ThemeId } from '../../lib/certificate';
import { useQrDataUrl } from '../../lib/hooks';

/* ================================================================
 *  Demo 1 — live batch generation console
 * ================================================================ */

const BATCH_ROWS = [
  { name: 'Priya Sharma', id: 'OWL-2026-8F3K2A', at: 4, color: '#F9C35B' },
  { name: 'Arjun Mehta', id: 'OWL-2026-Q7M4Z1', at: 22, color: '#8B95F5' },
  { name: 'Sara Iqbal', id: 'OWL-2026-H4N8V2', at: 42, color: '#5BC492' },
  { name: 'Daniel Okafor', id: 'OWL-2026-D2X9C5', at: 62, color: '#F08CA0' },
  { name: 'Mei Lin Chen', id: 'OWL-2026-T6R3B7', at: 82, color: '#F9C35B' },
];

const BATCH_TOTAL = 1248;

export function BatchDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });
  const [progress, setProgress] = useState(0);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!inView) return;
    setProgress(0);
    const iv = window.setInterval(() => {
      setProgress((p) => {
        const next = p + 1.4 + Math.random() * 1.4;
        if (next >= 100) {
          window.clearInterval(iv);
          return 100;
        }
        return next;
      });
    }, 55);
    return () => window.clearInterval(iv);
  }, [inView, run]);

  const done = progress >= 100;
  const count = Math.round((progress / 100) * BATCH_TOTAL);
  const elapsed = Math.round((progress / 100) * 134);
  const mm = Math.floor(elapsed / 60);
  const ss = `${elapsed % 60}`.padStart(2, '0');

  return (
    <div
      ref={ref}
      className="relative overflow-hidden rounded-[26px] border border-white/10 bg-ink-900 p-5 text-cream-50 shadow-[0_40px_90px_-30px_rgba(7,12,26,0.6)] sm:p-6"
    >
      <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />

      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-verify-500/15 text-verify-300">
            <FileSpreadsheet className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold">participants.csv</p>
            <p className="font-mono text-[11px] text-cream-100/45">1,248 rows · validated</p>
          </div>
        </div>
        <span
          className={`rounded-full px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] ${
            done
              ? 'bg-verify-500/20 text-verify-300'
              : progress > 0
                ? 'bg-gold-400/20 text-gold-300'
                : 'bg-white/10 text-cream-100/60'
          }`}
        >
          {done ? 'Complete' : progress > 0 ? 'Generating' : 'Ready'}
        </span>
      </div>

      <div className="relative mt-6">
        <div className="flex items-end justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-cream-100/45">Generating certificates</p>
          <p className="font-display text-2xl leading-none text-gold-300">{Math.round(progress)}%</p>
        </div>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="relative h-full rounded-full bg-gradient-to-r from-gold-500 to-gold-300 transition-[width] duration-100"
            style={{ width: `${progress}%` }}
          >
            {!done && progress > 0 ? (
              <span className="animate-shimmer absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
            ) : null}
          </div>
        </div>
        <div className="mt-2 flex justify-between font-mono text-[11px] text-cream-100/45">
          <span>{count.toLocaleString('en-IN')} / 1,248 generated</span>
          <span>
            elapsed {mm}:{ss}
          </span>
        </div>
      </div>

      <ul className="relative mt-5 divide-y divide-white/[0.06] rounded-2xl border border-white/[0.07] bg-white/[0.03]">
        {BATCH_ROWS.map((row) => {
          const state = progress >= row.at + 14 ? 'done' : progress >= row.at ? 'working' : 'pending';
          const initials = row.name
            .split(' ')
            .map((n) => n[0])
            .slice(0, 2)
            .join('');
          return (
            <li
              key={row.id}
              className={`flex items-center gap-3 px-3.5 py-2.5 transition-opacity duration-300 ${
                state === 'pending' ? 'opacity-35' : 'opacity-100'
              }`}
            >
              <span
                className="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-extrabold text-ink-950"
                style={{ backgroundColor: row.color }}
              >
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-cream-50">{row.name}</p>
                <p className="font-mono text-[10px] text-cream-100/40">{row.id}</p>
              </div>
              {state === 'done' ? (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-verify-500/20 text-verify-300">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
              ) : state === 'working' ? (
                <Loader2 className="h-4 w-4 animate-spin text-gold-300" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
              )}
            </li>
          );
        })}
      </ul>

      <div className="relative mt-5 flex items-center justify-between gap-3">
        <p className="text-[12px] text-cream-100/45">
          {done ? 'Done in 2m 14s — 1,248 emails queued.' : 'Live status updates, no refresh needed.'}
        </p>
        <button
          type="button"
          onClick={() => setRun((r) => r + 1)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-cream-50 transition hover:border-gold-400/60 hover:bg-white/[0.06]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Run again
        </button>
      </div>
    </div>
  );
}

/* ================================================================
 *  Demo 2 — QR scan → verified
 * ================================================================ */

const VERIFY_SAMPLE = SAMPLE_CERTS[0];

function Bracket({ className }: { className: string }) {
  return <span className={`pointer-events-none absolute h-5 w-5 border-verify-400 ${className}`} aria-hidden="true" />;
}

export function VerifyDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const [phase, setPhase] = useState<'scanning' | 'verified'>('scanning');
  const [cycle, setCycle] = useState(0);
  const qr = useQrDataUrl(`${window.location.origin}/verify?id=${VERIFY_SAMPLE.id}`, 360);

  useEffect(() => {
    if (!inView) return;
    setPhase('scanning');
    const t1 = window.setTimeout(() => setPhase('verified'), 1900);
    const t2 = window.setTimeout(() => setCycle((c) => c + 1), 5800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [inView, cycle]);

  const scanning = phase === 'scanning';

  return (
    <div
      ref={ref}
      className="relative overflow-hidden rounded-[26px] border border-white/10 bg-ink-900 p-5 text-cream-50 shadow-[0_40px_90px_-30px_rgba(7,12,26,0.6)] sm:p-6"
    >
      <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
      <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gold-500/15 blur-[70px]" />

      <div className="relative flex items-center justify-between">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-gold-300">Verification</p>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-cream-100/55">
          <span className={`h-1.5 w-1.5 rounded-full ${scanning ? 'animate-pulse bg-gold-400' : 'bg-verify-400'}`} />
          {scanning ? 'Scanning' : 'Live'}
        </span>
      </div>

      <div className="relative mt-5 flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-7">
        {/* QR */}
        <div className="relative shrink-0">
          <div className="relative rounded-2xl bg-white p-3.5 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.7)]">
            {qr ? (
              <img src={qr} alt="Sample certificate QR code" className="h-[148px] w-[148px] rounded-md" />
            ) : (
              <div className="h-[148px] w-[148px] animate-pulse rounded-md bg-cream-100" />
            )}
            {scanning ? (
              <span className="animate-scanline absolute inset-x-4 h-[2px] rounded-full bg-verify-400 shadow-[0_0_18px_4px_rgba(61,220,151,0.65)]" />
            ) : null}
          </div>
          <Bracket className="left-[-7px] top-[-7px] border-l-2 border-t-2" />
          <Bracket className="right-[-7px] top-[-7px] border-r-2 border-t-2" />
          <Bracket className="bottom-[-7px] left-[-7px] border-b-2 border-l-2" />
          <Bracket className="bottom-[-7px] right-[-7px] border-b-2 border-r-2" />
        </div>

        {/* result */}
        <div className="min-h-[188px] w-full flex-1">
          <AnimatePresence mode="wait">
            {scanning ? (
              <motion.div
                key="scan"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
              >
                <p className="text-lg font-bold leading-snug">Checking signature &amp; IPFS anchor…</p>
                <ul className="mt-4 space-y-2 font-mono text-[11.5px] text-cream-100/55">
                  <li>→ Reading ID {VERIFY_SAMPLE.id}</li>
                  <li>→ Verifying Ed25519 signature</li>
                  <li>→ Matching IPFS anchor</li>
                </ul>
              </motion.div>
            ) : (
              <motion.div
                key="ok"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
              >
                <span className="inline-flex items-center gap-1.5 rounded-full bg-verify-500/20 px-3 py-1 text-[10.5px] font-bold uppercase tracking-wider text-verify-300">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  Verified &amp; authentic
                </span>
                <p className="mt-3 font-display text-[1.9rem] leading-none">{VERIFY_SAMPLE.name}</p>
                <p className="mt-1.5 text-[13.5px] leading-snug text-cream-100/65">{VERIFY_SAMPLE.event}</p>
                <dl className="mt-4 grid grid-cols-2 gap-3">
                  <div>
                    <dt className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-cream-100/40">Issued</dt>
                    <dd className="mt-0.5 text-[13px] font-semibold">{formatCertDate(VERIFY_SAMPLE.date)}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-cream-100/40">IPFS anchor</dt>
                    <dd className="mt-0.5 font-mono text-[12px] text-verify-300">bafy…k2f9 ✓</dd>
                  </div>
                </dl>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="relative mt-5 flex items-center justify-between gap-3">
        <p className="text-[12px] text-cream-100/45">No app needed — the QR opens a signed verification page.</p>
        <button
          type="button"
          onClick={() => setCycle((c) => c + 1)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-cream-50 transition hover:border-gold-400/60 hover:bg-white/[0.06]"
        >
          <ScanLine className="h-3.5 w-3.5" />
          Scan again
        </button>
      </div>
    </div>
  );
}

/* ================================================================
 *  Demo 3 — live theme designer
 * ================================================================ */

const DESIGN_SAMPLE = SAMPLE_CERTS[0];

export function DesignDemo() {
  const [themeId, setThemeId] = useState<ThemeId>('gold');
  const t = CERT_THEMES[themeId];
  const qr = useQrDataUrl(`${window.location.origin}/verify?id=${DESIGN_SAMPLE.id}`, 160);

  return (
    <div className="relative overflow-hidden rounded-[26px] border border-ink-900/10 bg-white p-5 shadow-[0_40px_90px_-40px_rgba(7,12,26,0.35)] sm:p-6">
      {/* live preview */}
      <div className="rounded-2xl p-3 transition-colors duration-500 sm:p-4" style={{ backgroundColor: t.paperEdge }}>
        <div
          className="rounded-xl px-4 py-5 text-center transition-colors duration-500 sm:px-8 sm:py-6"
          style={{ backgroundColor: t.paper, border: `2px solid ${t.accent}` }}
        >
          <div
            className="mx-auto flex h-full flex-col items-center rounded-lg px-3 py-4 transition-colors duration-500 sm:px-6"
            style={{ border: `1px solid ${t.line}` }}
          >
            {/* header */}
            <div className="flex items-center gap-2">
              <span
                className="flex h-7 w-7 items-center justify-center gap-[3px] rounded-lg transition-colors duration-500"
                style={{ backgroundColor: t.badgeBg }}
              >
                <span className="h-2 w-2 rounded-full transition-colors duration-500" style={{ backgroundColor: t.badgeFg }} />
                <span className="h-2 w-2 rounded-full transition-colors duration-500" style={{ backgroundColor: t.badgeFg }} />
              </span>
              <span
                className="font-mono text-[9px] font-semibold uppercase tracking-[0.28em] transition-colors duration-500"
                style={{ color: t.ink }}
              >
                VeridOxx
              </span>
            </div>
            <p
              className="mt-3 font-mono text-[8.5px] font-semibold uppercase tracking-[0.24em] transition-colors duration-500"
              style={{ color: t.accentText }}
            >
              Certificate of Achievement
            </p>

            {/* body */}
            <p className="mt-4 font-display text-[15px] italic transition-colors duration-500" style={{ color: t.muted }}>
              This is to certify that
            </p>
            <p
              className="mt-1 font-display text-[34px] leading-none transition-colors duration-500 sm:text-[40px]"
              style={{ color: t.ink }}
            >
              {DESIGN_SAMPLE.name}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <span className="h-px w-10 transition-colors duration-500" style={{ backgroundColor: t.line }} />
              <span className="h-1.5 w-1.5 rotate-45 transition-colors duration-500" style={{ backgroundColor: t.accent }} />
              <span className="h-px w-10 transition-colors duration-500" style={{ backgroundColor: t.line }} />
            </div>
            <p className="mt-3 text-[11px] transition-colors duration-500" style={{ color: t.muted }}>
              has successfully completed
            </p>
            <p
              className="mt-1 text-[13.5px] font-bold leading-snug transition-colors duration-500"
              style={{ color: t.ink }}
            >
              {DESIGN_SAMPLE.event}
            </p>

            {/* footer */}
            <div className="mt-5 flex w-full items-end justify-between gap-3">
              <div className="text-left">
                <p
                  className="font-display text-lg italic leading-none transition-colors duration-500"
                  style={{ color: t.ink }}
                >
                  {DESIGN_SAMPLE.signatory}
                </p>
                <div className="mt-1.5 h-px w-20 transition-colors duration-500" style={{ backgroundColor: t.line }} />
                <p
                  className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.14em] transition-colors duration-500"
                  style={{ color: t.muted }}
                >
                  Authorised signatory
                </p>
              </div>
              <div className="flex flex-col items-center">
                {qr ? (
                  <img
                    src={qr}
                    alt="Sample QR code"
                    className="h-12 w-12 rounded-md border border-black/10 bg-white p-0.5"
                  />
                ) : (
                  <div className="h-12 w-12 animate-pulse rounded-md bg-white" />
                )}
                <p
                  className="mt-1 font-mono text-[7px] uppercase tracking-[0.12em] transition-colors duration-500"
                  style={{ color: t.muted }}
                >
                  {DESIGN_SAMPLE.id}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* swatches */}
      <div className="mt-5">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.18em] text-ink-900/45">
            Template · {t.name}
          </p>
          <span className="font-mono text-[10.5px] text-ink-900/35">Click to restyle</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {THEME_LIST.map((theme) => {
            const active = theme.id === themeId;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => setThemeId(theme.id)}
                aria-pressed={active}
                className={`flex items-center gap-2 rounded-full border px-3 py-2 text-left text-[12px] font-bold transition-all duration-300 ${
                  active
                    ? 'border-ink-900 bg-ink-900 text-cream-50 shadow-[0_10px_24px_-12px_rgba(7,12,26,0.6)]'
                    : 'border-ink-900/10 bg-white text-ink-900/70 hover:-translate-y-0.5 hover:border-ink-900/30'
                }`}
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-full ring-1 ring-black/10"
                  style={{ background: `linear-gradient(135deg, ${theme.swatch[0]} 50%, ${theme.swatch[1]} 50%)` }}
                />
                <span className="truncate">{theme.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
