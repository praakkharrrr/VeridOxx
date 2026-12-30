import { useEffect, useState, type RefObject } from 'react';
import { CERT_H, CERT_SCALE, CERT_W, drawCertificate, type CertSpec } from '../../lib/certificate';

const FONT_SPECS = [
  '400 80px "Instrument Serif"',
  'italic 400 30px "Instrument Serif"',
  'italic 400 46px "Instrument Serif"',
  '600 20px "JetBrains Mono"',
  '500 14px "JetBrains Mono"',
  '700 36px "Plus Jakarta Sans"',
  '500 21px "Plus Jakarta Sans"',
  '600 15px "Plus Jakarta Sans"',
  '500 15px "Plus Jakarta Sans"',
];

/**
 * Canvas-based certificate preview. Draws at 2× resolution (2400 × 1700 px)
 * so the PNG download is print-ready.
 */
export function CertificateCanvas({
  spec,
  qrDataUrl,
  canvasRef,
}: {
  spec: CertSpec;
  qrDataUrl: string | null;
  canvasRef: RefObject<HTMLCanvasElement | null>;
}) {
  const [fontTick, setFontTick] = useState(0);

  // Make sure the display fonts are loaded before painting on canvas.
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        await Promise.all(FONT_SPECS.map((f) => document.fonts.load(f)));
      } catch {
        /* fall back to system fonts */
      }
      if (alive) setFontTick((t) => t + 1);
    };
    load();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawCertificate(canvas, spec, qrDataUrl).catch(() => {
      /* rendering errors are surfaced by the download button */
    });
  }, [spec, qrDataUrl, fontTick, canvasRef]);

  return (
    <canvas
      ref={canvasRef}
      width={CERT_W * CERT_SCALE}
      height={CERT_H * CERT_SCALE}
      className="block h-auto w-full"
      aria-label="Live certificate preview"
    />
  );
}
