import { useMemo, useRef, type PointerEvent } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { BadgeCheck, QrCode, ShieldCheck } from 'lucide-react';
import { OwlMark } from './Logo';
import { useQrDataUrl } from '../lib/hooks';
import { SAMPLE_CERTS, formatCertDate } from '../lib/certificate';

function Corner({ className }: { className: string }) {
  return <span className={`pointer-events-none absolute h-4 w-4 border-gold-500/80 ${className}`} aria-hidden="true" />;
}

/** Hero certificate card: tilts with the pointer, with live QR and floating status chips. */
export function CertificateMock() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [9, -9]), { stiffness: 150, damping: 18 });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-11, 11]), { stiffness: 150, damping: 18 });

  const sample = SAMPLE_CERTS[0];
  const verifyUrl = useMemo(() => `${window.location.origin}/verify?id=${sample.id}`, [sample.id]);
  const qr = useQrDataUrl(verifyUrl, 320);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType === 'touch') return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="relative mx-auto w-full max-w-[560px] [perspective:1600px]"
    >
      {/* warm owl-eye glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-500/25 blur-[110px]" />
      <div className="pointer-events-none absolute left-[18%] top-[22%] h-28 w-28 rounded-full bg-gold-400/30 blur-3xl" />
      <div className="pointer-events-none absolute right-[16%] top-[24%] h-28 w-28 rounded-full bg-gold-400/30 blur-3xl" />

      <motion.div style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }} className="relative">
        {/* the certificate */}
        <div className="relative aspect-[6/5] w-full rounded-[24px] bg-gradient-to-br from-[#fcf9f3] to-[#f6f1e7] p-[11px] shadow-[0_50px_120px_-30px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.08)] sm:aspect-[4/3]">
          <div className="relative h-full w-full rounded-[15px] border-2 border-gold-400/90 p-[7px]">
            <div className="paper-texture relative flex h-full w-full flex-col items-center justify-between rounded-[9px] border border-gold-500/40 bg-[radial-gradient(120%_90%_at_50%_0%,#fffdf8_0%,#fbf6ea_55%,#f4ebd8_100%)] px-5 py-4 text-center sm:px-8 sm:py-7">
              <Corner className="left-2 top-2 border-l-2 border-t-2" />
              <Corner className="right-2 top-2 border-r-2 border-t-2" />
              <Corner className="bottom-2 left-2 border-b-2 border-l-2" />
              <Corner className="bottom-2 right-2 border-b-2 border-r-2" />

              {/* header */}
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2">
                  <OwlMark tone="light" className="h-7 w-7" />
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.3em] text-[#070c1a]">
                    VeridOxx
                  </span>
                </div>
                <p className="mt-3 font-mono text-[9px] font-medium uppercase tracking-[0.26em] text-[#a86a08] sm:text-[10px]">
                  Certificate of Achievement
                </p>
              </div>

              {/* recipient */}
              <div className="flex flex-col items-center">
                <p className="font-display text-sm italic text-[#070c1a]/60 sm:text-base">This is to certify that</p>
                <p className="mt-1.5 font-display text-[34px] leading-none text-[#070c1a] sm:text-[46px]">
                  {sample.name}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <span className="h-px w-10 bg-gold-500/60 sm:w-16" />
                  <span className="h-1.5 w-1.5 rotate-45 bg-gold-500" />
                  <span className="h-px w-10 bg-gold-500/60 sm:w-16" />
                </div>
                <p className="mt-3 text-[11px] text-[#070c1a]/65 sm:text-xs">has successfully completed</p>
                <p className="mt-1 max-w-[290px] text-[13px] font-bold leading-snug text-[#070c1a] sm:text-[15px]">
                  {sample.event}
                </p>
              </div>

              {/* footer */}
              <div className="flex w-full items-end justify-between gap-3">
                <div className="text-left">
                  <p className="font-display text-lg italic leading-none text-[#070c1a] sm:text-xl">
                    {sample.signatory}
                  </p>
                  <div className="mt-1.5 h-px w-24 bg-[#070c1a]/25 sm:w-28" />
                  <p className="mt-1.5 text-[9px] font-semibold uppercase tracking-wider text-[#070c1a]/75 sm:text-[10px]">
                    {sample.signatoryTitle}
                  </p>
                  <p className="mt-0.5 font-mono text-[8px] uppercase tracking-wider text-[#070c1a]/50 sm:text-[9px]">
                    Issued {formatCertDate(sample.date)}
                  </p>
                </div>
                <div className="flex flex-col items-center">
                  {qr ? (
                    <img
                      src={qr}
                      alt="Certificate verification QR code"
                      className="h-12 w-12 rounded-md border border-[#070c1a]/15 bg-[#ffffff] p-1 sm:h-[68px] sm:w-[68px]"
                    />
                  ) : (
                    <div className="h-12 w-12 animate-pulse rounded-md border border-[#070c1a]/15 bg-[#ffffff] sm:h-[68px] sm:w-[68px]" />
                  )}
                  <p className="mt-1 font-mono text-[7px] uppercase tracking-[0.14em] text-[#070c1a]/60 sm:text-[8px]">
                    {sample.id}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* floating chip — QR */}
        <div
          className="absolute left-1 top-6 hidden sm:block lg:-left-10 lg:top-10"
          style={{ transform: 'translateZ(70px)' }}
        >
          <div className="animate-floaty flex items-center gap-2 rounded-full border border-white/10 bg-ink-800/90 px-3.5 py-2 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.7)] backdrop-blur-xl">
            <ShieldCheck className="h-4 w-4 text-gold-300" />
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-cream-100/80">
              Unique ID &amp; QR
            </span>
          </div>
        </div>

        {/* floating chip — verified */}
        <div
          className="absolute -top-5 right-2 sm:right-[-18px] sm:top-10 lg:right-[-46px]"
          style={{ transform: 'translateZ(90px)' }}
        >
          <div className="animate-floaty flex items-center gap-2.5 rounded-2xl border border-white/10 bg-ink-800/95 px-3.5 py-2.5 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.8)] backdrop-blur-xl [animation-delay:0.9s]">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-verify-500/20 text-verify-400">
              <BadgeCheck className="h-4 w-4" />
            </span>
            <div className="text-left">
              <p className="text-[12px] font-bold leading-tight text-cream-50">Verified by VeridOxx</p>
              <p className="font-mono text-[10px] text-cream-100/50">Live database check</p>
            </div>
          </div>
        </div>

        {/* floating chip — free verification */}
        <div
          className="absolute -bottom-16 left-2 sm:-bottom-7 sm:left-[-18px] lg:left-[-36px]"
          style={{ transform: 'translateZ(80px)' }}
        >
          <div className="animate-floaty flex items-center gap-3 rounded-2xl border border-white/10 bg-ink-800/95 px-3.5 py-3 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.8)] backdrop-blur-xl [animation-delay:1.7s]">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-400 text-ink-950">
              <QrCode className="h-4 w-4" />
            </span>
            <div className="text-left">
              <p className="text-[12px] font-bold leading-tight text-cream-50">Free Verification</p>
              <p className="font-mono text-[10px] text-cream-100/55">Camera · Upload · ID</p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
