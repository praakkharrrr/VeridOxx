/* ------------------------------------------------------------------ *
 *  VeridOxx certificate engine
 *  - theme definitions shared by the canvas renderer and HTML previews
 *  - deterministic-ish ID generation
 *  - base64url payload encoding so a QR code can verify a certificate
 *    entirely client-side (no backend required for the demo)
 *  - full canvas renderer used by the Certificate Studio
 * ------------------------------------------------------------------ */

export const CERT_W = 1200;
export const CERT_H = 850;
export const CERT_SCALE = 2;

export type ThemeId = 'gold' | 'indigo' | 'forest' | 'onyx';

export interface CertTheme {
  id: ThemeId;
  name: string;
  dark: boolean;
  paper: string;
  paperEdge: string;
  ink: string;
  muted: string;
  accent: string;
  accentText: string;
  line: string;
  badgeBg: string;
  badgeFg: string;
  swatch: [string, string];
}

export const CERT_THEMES: Record<ThemeId, CertTheme> = {
  gold: {
    id: 'gold',
    name: 'Midnight Gold',
    dark: false,
    paper: '#FCF8EF',
    paperEdge: '#EFE4CE',
    ink: '#0B1226',
    muted: '#6E6552',
    accent: '#C08A26',
    accentText: '#9A6608',
    line: '#D8BF8A',
    badgeBg: '#0B1226',
    badgeFg: '#F9C35B',
    swatch: ['#F9C35B', '#0B1226'],
  },
  indigo: {
    id: 'indigo',
    name: 'Royal Indigo',
    dark: false,
    paper: '#F7F8FD',
    paperEdge: '#E3E6F5',
    ink: '#141A46',
    muted: '#5C6088',
    accent: '#3F4BC4',
    accentText: '#2F3AA8',
    line: '#AFB5E8',
    badgeBg: '#141A46',
    badgeFg: '#FFD37A',
    swatch: ['#6D78F2', '#141A46'],
  },
  forest: {
    id: 'forest',
    name: 'Evergreen',
    dark: false,
    paper: '#F6F9F2',
    paperEdge: '#E2ECD9',
    ink: '#10261A',
    muted: '#586A5D',
    accent: '#1F7A4D',
    accentText: '#17603B',
    line: '#9CC4AA',
    badgeBg: '#10261A',
    badgeFg: '#F9C35B',
    swatch: ['#2E9E68', '#10261A'],
  },
  onyx: {
    id: 'onyx',
    name: 'Onyx & Gold',
    dark: true,
    paper: '#0B1124',
    paperEdge: '#05080F',
    ink: '#F7F1E3',
    muted: '#A9A28F',
    accent: '#D9A441',
    accentText: '#F2B84B',
    line: '#7A6128',
    badgeBg: '#F2B84B',
    badgeFg: '#0B1124',
    swatch: ['#F2B84B', '#0B1124'],
  },
};

export const THEME_LIST: CertTheme[] = [CERT_THEMES.gold, CERT_THEMES.indigo, CERT_THEMES.forest, CERT_THEMES.onyx];

export interface CertSpec {
  id: string;
  name: string;
  event: string;
  achievement: string;
  date: string; // yyyy-mm-dd
  signatory: string;
  signatoryTitle: string;
  theme: ThemeId;
}

/** Compact payload embedded in QR links (kept small so QR codes stay scannable). */
export interface CertPayload {
  v: 1;
  id: string;
  n: string;
  e: string;
  d: string;
  s: string;
  st: string;
  t: ThemeId;
  /** Demo signature: a deterministic digest of every other field. */
  sig: string;
}

export type CertPayloadInput = Omit<CertPayload, 'sig'>;

/**
 * Demo signature for QR payloads. In production this is an Ed25519 signature
 * from the issuer's key; in this browser-only demo it is a deterministic
 * digest so that any edit to the payload is detected by the verifier.
 */
function signPayload(p: CertPayloadInput): string {
  const base = `${p.v}|${p.id}|${p.n}|${p.e}|${p.d}|${p.s}|${p.st}|${p.t}|veridox-demo-key`;
  let h1 = 2166136261;
  let h2 = 5381;
  for (let i = 0; i < base.length; i++) {
    const c = base.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 16777619);
    h2 = (Math.imul(h2, 33) + c) | 0;
  }
  return `${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}`;
}

export interface SampleCert extends CertSpec {
  cid: string;
  scans: number;
  issuer: string;
}

/* ----------------------------- helpers ----------------------------- */

const ID_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateCertId(): string {
  const arr = new Uint32Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 1e9);
  }
  let s = '';
  for (let i = 0; i < arr.length; i++) s += ID_ALPHABET[arr[i] % ID_ALPHABET.length];
  return `OWL-2026-${s}`;
}

export function todayIso(): string {
  const d = new Date();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function formatCertDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function specToPayload(spec: CertSpec): CertPayloadInput {
  return {
    v: 1,
    id: spec.id,
    n: spec.name,
    e: spec.event,
    d: spec.date,
    s: spec.signatory,
    st: spec.signatoryTitle,
    t: spec.theme,
  };
}

export function payloadToSpec(p: CertPayload): CertSpec {
  return {
    id: p.id,
    name: p.n,
    event: p.e,
    achievement: '',
    date: p.d,
    signatory: p.s,
    signatoryTitle: p.st,
    theme: p.t in CERT_THEMES ? p.t : 'gold',
  };
}

export function encodePayload(input: CertPayloadInput): string {
  const payload: CertPayload = { ...input, sig: signPayload(input) };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodePayload(s: string): CertPayload | null {
  try {
    const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const bin = atob(padded);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const obj = JSON.parse(new TextDecoder().decode(bytes)) as Partial<CertPayload>;
    if (
      !obj ||
      obj.v !== 1 ||
      typeof obj.id !== 'string' ||
      typeof obj.n !== 'string' ||
      typeof obj.e !== 'string' ||
      typeof obj.d !== 'string' ||
      typeof obj.sig !== 'string'
    ) {
      return null;
    }
    const input: CertPayloadInput = {
      v: 1,
      id: obj.id,
      n: obj.n,
      e: obj.e,
      d: obj.d,
      s: typeof obj.s === 'string' ? obj.s : '',
      st: typeof obj.st === 'string' ? obj.st : '',
      t: obj.t && obj.t in CERT_THEMES ? obj.t : 'gold',
    };
    // Any edit to the payload breaks the signature.
    if (signPayload(input) !== obj.sig) return null;
    return { ...input, sig: obj.sig };
  } catch {
    return null;
  }
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Deterministic pseudo IPFS CID for demo certificates (not a real multihash). */
export function pseudoCid(id: string): string {
  const seed = hashString(id);
  const alphabet = 'abcdefghijklmnopqrstuvwxyz234567';
  let out = 'bafybei';
  let x = seed || 1;
  for (let i = 0; i < 44; i++) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    out += alphabet[x % alphabet.length];
  }
  return out;
}

export function pseudoScans(id: string): number {
  return 40 + (hashString(`scans:${id}`) % 380);
}

/* --------------------------- sample registry --------------------------- */

export const SAMPLE_CERTS: SampleCert[] = [
  {
    id: 'OWL-2026-8F3K2A',
    name: 'Priya Sharma',
    event: 'Full-Stack Web Development — Cohort 12',
    achievement: 'for completing 480 hours of coursework and a capstone project with distinction',
    date: '2026-11-18',
    signatory: 'Ananya Rao',
    signatoryTitle: 'Program Director, TechBootcamp India',
    theme: 'gold',
    issuer: 'TechBootcamp India',
    cid: 'bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi',
    scans: 128,
  },
  {
    id: 'OWL-2026-Q7M4Z1',
    name: 'Arjun Mehta',
    event: 'HackWithIndia 2026 — Best AI Track',
    achievement: 'for building the winning AI-powered accessibility assistant in 36 hours',
    date: '2026-10-04',
    signatory: 'Priya Sharma',
    signatoryTitle: 'Founder, HackWithIndia',
    theme: 'indigo',
    issuer: 'HackWithIndia',
    cid: 'bafybeihdwdcefgh4dqkjv67uzcmw7ojee6xedzdetojuzjevtenxquvyku',
    scans: 342,
  },
  {
    id: 'OWL-2026-D2X9C5',
    name: 'Daniel Okafor',
    event: 'Security Awareness & Compliance 2026',
    achievement: 'for completing all eight modules with a score of 96%',
    date: '2026-09-22',
    signatory: 'Meera Krishnan',
    signatoryTitle: 'Head of Learning, Northwind Corp',
    theme: 'forest',
    issuer: 'Northwind Corp',
    cid: 'bafybeif2pall7dybz7vecqka3zo24irdwabwdi4wc55jznaq75q7eaavvu',
    scans: 57,
  },
];

export function findSampleCert(id: string): SampleCert | undefined {
  const norm = id.trim().toUpperCase();
  return SAMPLE_CERTS.find((c) => c.id.toUpperCase() === norm);
}

/* --------------------------- studio sample spec --------------------------- */

export function makeSampleSpec(): CertSpec {
  return {
    id: generateCertId(),
    name: 'Priya Sharma',
    event: 'Full-Stack Web Development — Cohort 12',
    achievement: 'for completing 480 hours of coursework and a capstone project with distinction',
    date: todayIso(),
    signatory: 'Ananya Rao',
    signatoryTitle: 'Program Director',
    theme: 'gold',
  };
}

/* ----------------------------- canvas drawing ----------------------------- */

function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed'));
    img.src = src;
  });
}

function drawSpaced(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacing: number,
  align: 'center' | 'left' | 'right' = 'center',
): number {
  const chars = Array.from(text);
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  chars.forEach((c, i) => {
    ctx.fillText(c, cx, y);
    cx += widths[i] + spacing;
  });
  ctx.textAlign = prevAlign;
  return total;
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  style: string,
  family: string,
  maxSize: number,
  minSize: number,
  maxWidth: number,
): number {
  let size = maxSize;
  while (size > minSize) {
    ctx.font = `${style} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
}

function drawOwlBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  bg: string,
  fg: string,
) {
  const u = size / 48;
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, 14 * u);
  ctx.fill();

  ctx.fillStyle = fg;
  // ear tufts
  ctx.beginPath();
  ctx.moveTo(13.9 * u, 21.6 * u);
  ctx.lineTo(12.4 * u, 11.4 * u);
  ctx.lineTo(21 * u, 16.8 * u);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(34.1 * u, 21.6 * u);
  ctx.lineTo(35.6 * u, 11.4 * u);
  ctx.lineTo(27 * u, 16.8 * u);
  ctx.closePath();
  ctx.fill();
  // head
  ctx.beginPath();
  ctx.arc(24 * u, 27.6 * u, 11.6 * u, 0, Math.PI * 2);
  ctx.fill();
  // eyes
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(19.6 * u, 26.4 * u, 4.7 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(28.4 * u, 26.4 * u, 4.7 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.arc(19.6 * u, 26.4 * u, 2.1 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(28.4 * u, 26.4 * u, 2.1 * u, 0, Math.PI * 2);
  ctx.fill();
  // beak
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(24 * u, 30.2 * u);
  ctx.lineTo(26.3 * u, 33.2 * u);
  ctx.lineTo(24 * u, 36.4 * u);
  ctx.lineTo(21.7 * u, 33.2 * u);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Renders a complete certificate onto the given canvas (2400 × 1700 px).
 * All coordinates below are in a 1200 × 850 logical space.
 */
export async function drawCertificate(
  canvas: HTMLCanvasElement,
  spec: CertSpec,
  qrDataUrl: string | null,
): Promise<void> {
  const theme = CERT_THEMES[spec.theme] ?? CERT_THEMES.gold;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const targetW = CERT_W * CERT_SCALE;
  const targetH = CERT_H * CERT_SCALE;
  if (canvas.width !== targetW) canvas.width = targetW;
  if (canvas.height !== targetH) canvas.height = targetH;

  ctx.setTransform(CERT_SCALE, 0, 0, CERT_SCALE, 0, 0);
  ctx.clearRect(0, 0, CERT_W, CERT_H);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';

  let qrImg: HTMLImageElement | null = null;
  if (qrDataUrl) {
    qrImg = await loadImage(qrDataUrl).catch(() => null);
  }

  const display = '"Instrument Serif", Georgia, "Times New Roman", serif';
  const sans = '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  const mono = '"JetBrains Mono", ui-monospace, Menlo, monospace';

  /* 1 — paper */
  ctx.fillStyle = theme.paper;
  ctx.fillRect(0, 0, CERT_W, CERT_H);

  const glow = ctx.createRadialGradient(CERT_W / 2, CERT_H * 0.4, 40, CERT_W / 2, CERT_H * 0.46, 800);
  glow.addColorStop(0, theme.dark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.7)');
  glow.addColorStop(0.55, 'rgba(255,255,255,0)');
  glow.addColorStop(1, withAlpha(theme.paperEdge, theme.dark ? 0.95 : 0.9));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CERT_W, CERT_H);

  /* 2 — borders */
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(26, 26, CERT_W - 52, CERT_H - 52);
  ctx.strokeStyle = withAlpha(theme.line, 0.95);
  ctx.lineWidth = 1;
  ctx.strokeRect(38, 38, CERT_W - 76, CERT_H - 76);

  const corners: Array<[number, number]> = [
    [38, 38],
    [CERT_W - 38, 38],
    [38, CERT_H - 38],
    [CERT_W - 38, CERT_H - 38],
  ];
  corners.forEach(([x, y]) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  });

  /* 3 — header */
  drawOwlBadge(ctx, CERT_W / 2, 90, 46, theme.badgeBg, theme.badgeFg);

  ctx.fillStyle = theme.accentText;
  ctx.font = `600 19px ${mono}`;
  drawSpaced(ctx, 'CERTIFICATE OF ACHIEVEMENT', CERT_W / 2, 174, 6.5, 'center');

  /* 4 — certify line */
  ctx.fillStyle = theme.muted;
  ctx.font = `italic 400 30px ${display}`;
  ctx.fillText('This is to certify that', CERT_W / 2, 238);

  /* 5 — recipient name */
  const name = (spec.name || 'Recipient Name').trim();
  const nameSize = fitFont(ctx, name, '400', display, 88, 44, 900);
  ctx.fillStyle = theme.ink;
  ctx.font = `400 ${nameSize}px ${display}`;
  ctx.fillText(name, CERT_W / 2, 328);

  /* flourish */
  const fy = 354;
  const flourish = ctx.createLinearGradient(390, 0, 810, 0);
  flourish.addColorStop(0, withAlpha(theme.accent, 0));
  flourish.addColorStop(0.5, theme.accent);
  flourish.addColorStop(1, withAlpha(theme.accent, 0));
  ctx.fillStyle = flourish;
  ctx.fillRect(390, fy - 1, 420, 2);
  ctx.save();
  ctx.translate(CERT_W / 2, fy);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = theme.accent;
  ctx.fillRect(-4.5, -4.5, 9, 9);
  ctx.restore();

  /* 6 — completion line */
  ctx.fillStyle = theme.muted;
  ctx.font = `500 21px ${sans}`;
  ctx.fillText('has successfully completed', CERT_W / 2, 402);

  /* 7 — programme / event */
  const eventName = (spec.event || 'Certificate Programme').trim();
  const evSize = fitFont(ctx, eventName, '700', sans, 36, 22, 920);
  ctx.fillStyle = theme.ink;
  ctx.font = `700 ${evSize}px ${sans}`;
  ctx.fillText(eventName, CERT_W / 2, 452);

  /* 8 — achievement line */
  const achievement = (spec.achievement || '').trim();
  if (achievement) {
    const achSize = fitFont(ctx, achievement, 'italic 400', display, 27, 18, 900);
    ctx.fillStyle = theme.muted;
    ctx.font = `italic 400 ${achSize}px ${display}`;
    ctx.fillText(achievement, CERT_W / 2, 498);
  }

  /* 9 — seal */
  const sealX = CERT_W / 2;
  const sealY = 660;
  ctx.save();
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 60, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([3, 5]);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 51, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(sealX - 16, sealY - 12);
  ctx.lineTo(sealX - 4, sealY + 1);
  ctx.lineTo(sealX + 18, sealY - 22);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = theme.accentText;
  ctx.font = `600 12px ${mono}`;
  drawSpaced(ctx, 'VERIFIED', sealX, sealY + 28, 3, 'center');
  ctx.fillStyle = theme.muted;
  ctx.font = `500 8px ${mono}`;
  drawSpaced(ctx, 'VERIDOXX', sealX, sealY + 44, 2, 'center');

  /* 10 — date under seal */
  ctx.fillStyle = theme.muted;
  ctx.font = `500 15px ${sans}`;
  ctx.fillText(`Issued on ${formatCertDate(spec.date)}`, sealX, 754);

  /* 11 — signature block (left) */
  const leftCx = 218;
  const sig = (spec.signatory || 'Program Director').trim();
  const sigSize = fitFont(ctx, sig, 'italic 400', display, 46, 26, 260);
  ctx.fillStyle = theme.ink;
  ctx.font = `italic 400 ${sigSize}px ${display}`;
  ctx.fillText(sig, leftCx, 660);

  ctx.fillStyle = withAlpha(theme.ink, 0.25);
  ctx.fillRect(leftCx - 125, 682, 250, 1.5);

  const sigTitle = (spec.signatoryTitle || '').trim();
  if (sigTitle) {
    const stSize = fitFont(ctx, sigTitle, '600', sans, 15, 11, 250);
    ctx.fillStyle = theme.ink;
    ctx.font = `600 ${stSize}px ${sans}`;
    ctx.fillText(sigTitle, leftCx, 708);
  }

  ctx.fillStyle = theme.muted;
  ctx.font = `500 11px ${mono}`;
  drawSpaced(ctx, 'AUTHORISED SIGNATORY', leftCx, 734, 1.6, 'center');

  /* 12 — QR block (right) */
  const qrSize = 136;
  const qrX = 1012;
  const qrY = 588;
  const qrCx = qrX + qrSize / 2;
  const pad = 9;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(qrX - pad, qrY - pad, qrSize + pad * 2, qrSize + pad * 2, 12);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = withAlpha(theme.accent, 0.55);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(qrX - pad, qrY - pad, qrSize + pad * 2, qrSize + pad * 2, 12);
  ctx.stroke();

  if (qrImg) {
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
  } else {
    // placeholder grid while the QR code is generated
    ctx.fillStyle = '#E8E3D6';
    const cells = 9;
    const cell = qrSize / cells;
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        if ((r * 7 + c * 3 + r * c) % 3 === 0) {
          ctx.fillRect(qrX + c * cell, qrY + r * cell, cell - 1, cell - 1);
        }
      }
    }
  }

  ctx.fillStyle = theme.muted;
  ctx.font = `600 10px ${mono}`;
  drawSpaced(ctx, 'SCAN TO VERIFY', qrCx, qrY + qrSize + 28, 2.5, 'center');

  ctx.fillStyle = theme.ink;
  ctx.font = `600 13px ${mono}`;
  drawSpaced(ctx, spec.id, qrCx, qrY + qrSize + 48, 1, 'center');

  /* 13 — footer microcopy */
  ctx.fillStyle = withAlpha(theme.muted, 0.85);
  ctx.font = `500 10px ${mono}`;
  drawSpaced(ctx, 'VERIFY ANYTIME AT VERIDOXX.APP/VERIFY  ·  ANCHORED ON IPFS', CERT_W / 2, 790, 1.6, 'center');
}
