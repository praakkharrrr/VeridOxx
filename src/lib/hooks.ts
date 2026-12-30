import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

/**
 * Generates a QR code data URL for the given text.
 * Returns null until the code has been generated.
 */
export function useQrDataUrl(text: string, width = 320): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (!text) {
      setUrl(null);
      return;
    }
    QRCode.toDataURL(text, {
      errorCorrectionLevel: 'M',
      margin: 0,
      width,
      color: { dark: '#0B1226', light: '#FFFFFF' },
    })
      .then((u) => {
        if (alive) setUrl(u);
      })
      .catch(() => {
        if (alive) setUrl(null);
      });
    return () => {
      alive = false;
    };
  }, [text, width]);

  return url;
}

/** Locks page scroll while `locked` is true. */
export function useBodyLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [locked]);
}

/** Formats an integer with Indian digit grouping, e.g. 1248 -> "1,248". */
export function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('en-IN');
}

/** Formats a rupee amount without decimals, e.g. 1999 -> "₹1,999". */
export function formatINR(n: number): string {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

/**
 * Copies text to the clipboard. Uses the async Clipboard API when available
 * and falls back to a hidden textarea + execCommand for older browsers or
 * contexts where the Clipboard API is blocked.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.left = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
