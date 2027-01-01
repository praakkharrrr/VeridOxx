import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Download, ExternalLink, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import {
  THEME_LIST,
  encodePayload,
  makeSampleSpec,
  specToPayload,
  type CertSpec,
  type ThemeId,
} from '../lib/certificate';
import { copyText, useQrDataUrl } from '../lib/hooks';
import { CertificateCanvas } from '../components/studio/CertificateCanvas';
import { Button, ButtonLink, Container, Eyebrow, Reveal } from '../components/ui';

function Field({
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  type = 'text',
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  type?: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="field-label flex items-baseline justify-between gap-2">
        <span>{label}</span>
        {hint ? <span className="normal-case tracking-normal text-ink-900/35">{hint}</span> : null}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        className="field"
      />
    </label>
  );
}

export function Studio() {
  const [spec, setSpec] = useState<CertSpec>(() => makeSampleSpec());
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const toastTimer = useRef<number | null>(null);

  const payloadStr = useMemo(() => encodePayload(specToPayload(spec)), [spec]);
  const verifyUrl = useMemo(
    () => `${window.location.origin}/verify?id=${spec.id}&p=${payloadStr}`,
    [spec.id, payloadStr],
  );
  const qr = useQrDataUrl(verifyUrl, 480);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3400);
  };

  const update = <K extends keyof CertSpec>(key: K, value: CertSpec[K]) =>
    setSpec((s) => ({ ...s, [key]: value }));

  const reset = () => {
    setSpec(makeSampleSpec());
    showToast('Reset to the sample certificate.');
  };

  const copyId = async () => {
    const ok = await copyText(spec.id);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setDownloading(true);
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const slug =
          (spec.name || 'recipient')
            .trim()
            .replace(/[^a-z0-9]+/gi, '-')
            .replace(/^-+|-+$/g, '') || 'recipient';
        a.href = url;
        a.download = `VeridOxx-Certificate-${slug}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        showToast('Certificate downloaded — scan its QR code to verify.');
      } else {
        showToast('Could not render the certificate. Please try again.');
      }
      setDownloading(false);
    }, 'image/png');
  };

  return (
    <>
      {/* hero */}
      <section className="relative overflow-hidden bg-ink-900 pb-28 pt-32 text-cream-50 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 bg-grid-dark [mask-image:radial-gradient(ellipse_70%_65%_at_50%_0%,black_35%,transparent_100%)]" />
        <div className="pointer-events-none absolute -top-48 left-1/2 h-[540px] w-[900px] -translate-x-1/2 rounded-full bg-gold-500/[0.16] blur-[150px]" />

        <Container className="relative text-center">
          <Eyebrow tone="dark" className="justify-center">
            Certificate Studio · Live demo
          </Eyebrow>
          <h1 className="mx-auto mt-5 max-w-3xl font-display text-[2.7rem] leading-[1.02] tracking-[-0.01em] sm:text-5xl lg:text-[3.9rem]">
            Design it. Generate it. <span className="text-gradient-gold italic">Verify it.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-cream-100/65 sm:text-lg">
            This is a live demo of VeridOxx&apos;s certificate engine. Edit the fields, pick a theme, and download a real,
            QR-verifiable certificate — rendered right in your browser.
          </p>
        </Container>
      </section>

      <section className="relative bg-cream-50 pb-24 sm:pb-28">
        <Container>
          <div className="-mt-14 grid items-start gap-6 lg:grid-cols-[400px_1fr] xl:gap-8">
            {/* editor */}
            <Reveal>
              <div className="rounded-[26px] border border-ink-900/10 bg-white p-6 shadow-lift lg:sticky lg:top-24">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.18em] text-ink-900/45">
                    Certificate details
                  </p>
                  <button
                    type="button"
                    onClick={reset}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-900/55 transition hover:text-ink-900"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset
                  </button>
                </div>

                <div className="mt-5 space-y-4">
                  <Field
                    label="Recipient name"
                    value={spec.name}
                    onChange={(v) => update('name', v)}
                    placeholder="e.g. Priya Sharma"
                    maxLength={44}
                  />
                  <Field
                    label="Programme / event"
                    value={spec.event}
                    onChange={(v) => update('event', v)}
                    placeholder="e.g. Full-Stack Web Development — Cohort 12"
                    maxLength={64}
                  />
                  <Field
                    label="Achievement line"
                    value={spec.achievement}
                    onChange={(v) => update('achievement', v)}
                    placeholder="e.g. for outstanding performance in the AI track"
                    maxLength={96}
                    hint="optional"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Date issued" type="date" value={spec.date} onChange={(v) => update('date', v)} />
                    <Field
                      label="Signed by"
                      value={spec.signatory}
                      onChange={(v) => update('signatory', v)}
                      placeholder="e.g. Ananya Rao"
                      maxLength={26}
                    />
                  </div>
                  <Field
                    label="Signatory title"
                    value={spec.signatoryTitle}
                    onChange={(v) => update('signatoryTitle', v)}
                    placeholder="e.g. Program Director"
                    maxLength={38}
                  />

                  <div>
                    <span className="field-label">Certificate theme</span>
                    <div className="grid grid-cols-2 gap-2">
                      {THEME_LIST.map((t) => {
                        const active = spec.theme === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => update('theme', t.id as ThemeId)}
                            aria-pressed={active}
                            className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                              active
                                ? 'border-ink-900 bg-ink-900 text-cream-50'
                                : 'border-ink-900/10 bg-white text-ink-900/70 hover:border-ink-900/30'
                            }`}
                          >
                            <span
                              className="h-4 w-4 shrink-0 rounded-full ring-1 ring-black/10"
                              style={{
                                background: `linear-gradient(135deg, ${t.swatch[0]} 50%, ${t.swatch[1]} 50%)`,
                              }}
                            />
                            <span className="truncate">{t.name}</span>
                            {active ? <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-gold-300" strokeWidth={3} /> : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="mt-6 rounded-2xl border border-ink-900/[0.08] bg-cream-50 px-4 py-3">
                  <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-ink-900/55">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                    Every edit re-renders the certificate instantly — nothing leaves your browser.
                  </p>
                </div>
              </div>
            </Reveal>

            {/* preview */}
            <Reveal delay={0.1}>
              <div className="rounded-[26px] border border-ink-900/10 bg-white p-4 shadow-lift sm:p-5">
                <div className="overflow-hidden rounded-[16px] bg-ink-900/[0.06] ring-1 ring-ink-900/10">
                  <CertificateCanvas spec={spec} qrDataUrl={qr} canvasRef={canvasRef} />
                </div>

                <div className="mt-4 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full border border-ink-900/10 bg-cream-50 px-3 py-1.5 font-mono text-[11px] font-medium text-ink-900/70">
                      {spec.id}
                    </span>
                    <button
                      type="button"
                      onClick={copyId}
                      className="inline-flex items-center gap-1.5 rounded-full border border-ink-900/10 bg-white px-3 py-1.5 text-xs font-bold text-ink-900/60 transition hover:border-ink-900/30 hover:text-ink-900"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-verify-600" strokeWidth={3} />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copied ? 'Copied' : 'Copy ID'}
                    </button>
                    <span className="font-mono text-[10.5px] text-ink-900/35">PNG · 2400 × 1700 px</span>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <Button onClick={download} disabled={downloading}>
                      <Download className="h-4 w-4" />
                      {downloading ? 'Rendering…' : 'Download PNG'}
                    </Button>
                    <ButtonLink to={verifyUrl} target="_blank" rel="noreferrer" variant="outline-light">
                      <ExternalLink className="h-4 w-4" /> Verify this certificate
                    </ButtonLink>
                  </div>
                </div>

                <p className="mt-4 flex items-start gap-2 border-t border-ink-900/[0.07] pt-4 text-[12.5px] leading-relaxed text-ink-900/50">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-verify-600" />
                  The QR code links to VeridOxx&apos;s verifier with this certificate&apos;s details signed into the URL.
                  Download the PNG and scan it with your phone — or tap “Verify this certificate” — to see the full
                  verification flow.
                </p>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* toast */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-4 bottom-6 z-[60] mx-auto w-fit max-w-[92vw] rounded-full border border-white/10 bg-ink-900 px-5 py-3 text-sm font-semibold text-cream-50 shadow-lift"
            role="status"
          >
            <span className="flex items-center gap-2">
              <Check className="h-4 w-4 shrink-0 text-verify-400" strokeWidth={3} />
              {toast}
            </span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
