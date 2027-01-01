import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  Camera,
  Check,
  Loader2,
  QrCode,
  RotateCcw,
  SearchX,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api';
import { Button, Container, Eyebrow } from '../components/ui';

interface VerifyResult {
  status: 'valid' | 'revoked' | 'expired' | 'suspended' | 'not_found';
  label: string;
  certificate_id?: string;
  event_name?: string;
  issuer?: string;
  issue_date?: string;
  student_name?: string;
  college_name?: string | null;
  achievement?: string | null;
  course_name?: string | null;
  completion_date?: string | null;
  revocation_reason?: string | null;
  verification_count?: number;
  lookup?: string;
}

/** Extracts { id, token } from a QR URL or raw certificate ID string. */
function parseQrContent(raw: string): { id?: string; token?: string } {
  const text = raw.trim();
  try {
    const url = new URL(text);
    const token = url.searchParams.get('token');
    const id = url.searchParams.get('id');
    if (token) return { token };
    if (id) return { id };
  } catch {
    /* not a URL — treat as raw certificate ID */
  }
  return { id: text };
}

export function Verify() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('id') || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Camera scanning state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const [decodingFile, setDecodingFile] = useState(false);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const runVerify = useCallback(async (id?: string | null, token?: string | null) => {
    const cleanId = (id || '').trim();
    const cleanTok = (token || '').trim();
    if (!cleanId && !cleanTok) return;
    setLoading(true);
    setError(null);
    try {
      const qs = cleanTok
        ? `token=${encodeURIComponent(cleanTok)}`
        : `id=${encodeURIComponent(cleanId)}`;
      const data = await apiRequest<VerifyResult>(`/api/verify?${qs}`);
      setResult(data);
    } catch {
      setError('Verification service is currently unreachable. Ensure the VeridOxx API is running.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = params.get('id');
    const tok = params.get('token');
    if (id || tok) {
      runVerify(id, tok);
    }
  }, [params, runVerify]);

  const handleDecodedQr = useCallback(
    (raw: string) => {
      stopCamera();
      const parsed = parseQrContent(raw);
      if (parsed.token) {
        setQuery('');
        setParams({ token: parsed.token });
        runVerify(null, parsed.token);
      } else if (parsed.id) {
        setQuery(parsed.id);
        setParams({ id: parsed.id });
        runVerify(parsed.id, null);
      }
    },
    [runVerify, setParams, stopCamera],
  );

  const scanFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) {
      rafRef.current = window.requestAnimationFrame(scanFrame);
      return;
    }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert',
      });
      if (code?.data) {
        handleDecodedQr(code.data);
        return;
      }
    }
    rafRef.current = window.requestAnimationFrame(scanFrame);
  }, [handleDecodedQr]);

  const startCamera = async () => {
    setError(null);
    setCameraError(null);
    setResult(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not supported in this browser. Try uploading a certificate image instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => null);
        }
        rafRef.current = window.requestAnimationFrame(scanFrame);
      }, 60);
    } catch {
      setCameraError('Could not access camera. Please allow camera permission or upload an image file.');
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setCameraError(null);
    setResult(null);

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (isPdf) {
      setDecodingFile(true);
      try {
        const fd = new FormData();
        fd.append('file', file);
        const data = await apiRequest<VerifyResult>('/api/verify/pdf', {
          method: 'POST',
          body: fd,
        });
        setResult(data);
        if (data.certificate_id) {
          setQuery(data.certificate_id);
          setParams({ id: data.certificate_id });
        }
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.detail
            : 'Could not verify the uploaded PDF. Please try another file or enter the certificate ID manually.',
        );
      } finally {
        setDecodingFile(false);
      }
      return;
    }

    if (!file.type.startsWith('image/')) {
      setError('Please upload a PDF certificate or a PNG, JPG, or WebP image.');
      return;
    }

    setDecodingFile(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('read failed'));
        reader.readAsDataURL(file);
      });

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('image decode failed'));
        image.src = dataUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('canvas unavailable');
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      });

      if (!code?.data) {
        setError('No QR code was detected in that image. Try a clearer crop of the QR code or enter the certificate ID manually.');
        return;
      }

      handleDecodedQr(code.data);
    } catch {
      setError('Could not read the uploaded image. Please try another file.');
    } finally {
      setDecodingFile(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    stopCamera();
    setParams({ id: query.trim() });
    runVerify(query.trim(), null);
  };

  return (
    <>
      <section className="relative overflow-hidden bg-ink-900 pb-36 pt-32 text-cream-50 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 bg-grid-dark [mask-image:radial-gradient(ellipse_70%_65%_at_50%_0%,black_35%,transparent_100%)]" />
        <div className="pointer-events-none absolute -top-48 left-1/2 h-[540px] w-[900px] -translate-x-1/2 rounded-full bg-gold-500/[0.16] blur-[150px]" />
        <Container className="relative text-center">
          <Eyebrow tone="dark" className="justify-center">
            Public Verification Portal
          </Eyebrow>
          <h1 className="mx-auto mt-5 max-w-3xl font-display text-[2.7rem] leading-[1.02] tracking-[-0.01em] sm:text-5xl lg:text-[3.9rem]">
            Verify a certificate in <span className="text-gradient-gold italic">real time</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-cream-100/65 sm:text-lg">
            Enter a certificate ID, scan a QR code with your camera, or upload a certificate image. Validity is checked
            directly against the live VeridOxx database.
          </p>
        </Container>
      </section>

      <section className="relative bg-cream-50 pb-24 sm:pb-28">
        <Container>
          <div className="-mt-24 mx-auto max-w-3xl rounded-[30px] border border-ink-900/10 bg-white p-6 shadow-lift sm:p-9">
            <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <QrCode className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-900/35" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="OLF-2026-XXXXXXXX"
                  className="field h-14 rounded-2xl pl-12 font-mono uppercase tracking-wider"
                />
              </div>
              <Button type="submit" size="lg" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Verify
              </Button>
            </form>

            {/* Camera & Upload Action Row */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={cameraOpen ? stopCamera : startCamera}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${
                  cameraOpen
                    ? 'border-berry-500/40 bg-berry-500/10 text-berry-600'
                    : 'border-ink-900/15 bg-cream-50 text-ink-900 hover:border-gold-500 hover:bg-gold-100/60'
                }`}
              >
                {cameraOpen ? <X className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5 text-gold-700" />}
                {cameraOpen ? 'Stop Camera' : 'Scan with Camera'}
              </button>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink-900/15 bg-cream-50 px-4 py-2 text-xs font-bold text-ink-900 transition hover:border-gold-500 hover:bg-gold-100/60">
                {decodingFile ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-gold-700" />
                ) : (
                  <Upload className="h-3.5 w-3.5 text-gold-700" />
                )}
                {decodingFile ? 'Scanning file…' : 'Upload PDF / Image'}
                <input
                  type="file"
                  accept="application/pdf,.pdf,image/png,image/jpeg,image/webp"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <span className="text-[11px] text-ink-900/45">
                Supports live camera QR scan, PDF certificate, or PNG/JPG/WebP upload.
              </span>
            </div>

            {/* Live Camera Scanner Viewport */}
            {cameraOpen ? (
              <div className="mt-5 overflow-hidden rounded-[22px] border border-gold-500/40 bg-ink-950 p-3">
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
                  <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-44 w-44 rounded-2xl border-2 border-gold-400 shadow-[0_0_0_9999px_rgba(4,6,13,0.45)]" />
                  </div>
                </div>
                <p className="mt-2.5 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-gold-300">
                  Point your camera at the certificate QR code
                </p>
                <canvas ref={canvasRef} className="hidden" />
              </div>
            ) : null}

            {cameraError ? (
              <div className="mt-4 rounded-2xl border border-gold-500/40 bg-gold-100/60 p-4 text-xs font-medium text-ink-900">
                {cameraError}
              </div>
            ) : null}

            {error ? (
              <div className="mt-5 rounded-2xl border border-berry-500/30 bg-berry-500/10 p-4 text-sm font-medium text-berry-600">
                {error}
              </div>
            ) : null}

            {result ? (
              <div className="mt-7">
                {result.status === 'valid' ? (
                  <div className="overflow-hidden rounded-[24px] border border-verify-500/30 bg-verify-100/40">
                    <div className="flex items-center gap-3.5 border-b border-verify-500/20 bg-verify-100/60 p-5">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-verify-500 text-white">
                        <Check className="h-6 w-6" strokeWidth={3} />
                      </span>
                      <div>
                        <p className="font-display text-3xl text-ink-900">Valid Certificate</p>
                        <p className="text-xs text-ink-900/60">Verified directly against the live VeridOxx registry.</p>
                      </div>
                    </div>
                    <dl className="grid gap-4 p-6 sm:grid-cols-2 text-sm">
                      <div>
                        <dt className="font-mono text-[10px] uppercase text-ink-900/45">Recipient</dt>
                        <dd className="mt-1 font-display text-2xl text-ink-900">{result.student_name}</dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[10px] uppercase text-ink-900/45">Certificate ID</dt>
                        <dd className="mt-1 font-mono font-bold">{result.certificate_id}</dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[10px] uppercase text-ink-900/45">Event</dt>
                        <dd className="mt-1 font-semibold">{result.event_name}</dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[10px] uppercase text-ink-900/45">Issuer</dt>
                        <dd className="mt-1 font-semibold">{result.issuer}</dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[10px] uppercase text-ink-900/45">Issue Date</dt>
                        <dd className="mt-1 font-semibold">{result.issue_date}</dd>
                      </div>
                      {result.college_name ? (
                        <div>
                          <dt className="font-mono text-[10px] uppercase text-ink-900/45">College / Org</dt>
                          <dd className="mt-1 font-semibold">{result.college_name}</dd>
                        </div>
                      ) : null}
                      {result.achievement ? (
                        <div className="sm:col-span-2">
                          <dt className="font-mono text-[10px] uppercase text-ink-900/45">Achievement</dt>
                          <dd className="mt-1 font-semibold">{result.achievement}</dd>
                        </div>
                      ) : null}
                      <div>
                        <dt className="font-mono text-[10px] uppercase text-ink-900/45">Verification Checks</dt>
                        <dd className="mt-1 font-mono text-xs">{result.verification_count}</dd>
                      </div>
                    </dl>
                  </div>
                ) : result.status === 'not_found' ? (
                  <div className="flex items-start gap-4 rounded-[24px] border border-gold-500/30 bg-gold-100/50 p-6">
                    <SearchX className="h-6 w-6 shrink-0 text-gold-700" />
                    <div>
                      <p className="font-display text-2xl text-ink-900">Not Found</p>
                      <p className="mt-1 text-sm text-ink-900/65">
                        No certificate matching <span className="font-mono font-bold">{result.lookup}</span> exists in
                        the registry.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-4 rounded-[24px] border border-berry-500/30 bg-berry-500/10 p-6">
                    {result.status === 'revoked' ? (
                      <ShieldAlert className="h-6 w-6 shrink-0 text-berry-600" />
                    ) : (
                      <AlertTriangle className="h-6 w-6 shrink-0 text-berry-600" />
                    )}
                    <div>
                      <p className="font-display text-2xl text-ink-900">{result.label}</p>
                      <p className="mt-1 text-sm text-ink-900/70">
                        Certificate <span className="font-mono font-bold">{result.certificate_id}</span> is currently{' '}
                        <strong>{result.status}</strong>.
                        {result.revocation_reason ? ` Reason: ${result.revocation_reason}` : ''}
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-4">
                  <Button
                    variant="outline-light"
                    size="sm"
                    onClick={() => {
                      setResult(null);
                      setQuery('');
                      setParams({});
                    }}
                  >
                    <RotateCcw className="h-4 w-4" /> Verify another
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </Container>
      </section>
    </>
  );
}
