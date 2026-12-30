import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bold,
  Copy,
  FileImage,
  Italic,
  Layers,
  Loader2,
  Move,
  PenTool,
  Plus,
  QrCode,
  Redo2,
  Save,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  Upload,
} from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import { PREMADE_TEMPLATES, type PremadeTemplate, type StudioElement } from '../../lib/premadeTemplates';

interface TemplateItem {
  id: string;
  name: string;
  mode: string;
  orientation: string;
  width: number;
  height: number;
  latest_version_number: number;
  published_version_id: string | null;
  latest_version: {
    id: string;
    version_number: number;
    is_published: boolean;
    has_background: boolean;
    background_mime?: string | null;
    design_json: {
      theme?: string;
      backgroundColor?: string;
      elements?: StudioElement[];
    };
  } | null;
}

const DYNAMIC_FIELDS = [
  '{{student_name}}',
  '{{college_name}}',
  '{{event_name}}',
  '{{certificate_id}}',
  '{{issue_date}}',
  '{{completion_date}}',
  '{{achievement}}',
  '{{course_name}}',
  '{{qr_code}}',
];

const SIZE_PRESETS = [
  { label: 'Landscape (1200×850)', width: 1200, height: 850, orientation: 'landscape' },
  { label: 'Portrait (850×1200)', width: 850, height: 1200, orientation: 'portrait' },
  { label: 'A4 Landscape (1123×794)', width: 1123, height: 794, orientation: 'landscape' },
  { label: 'A4 Portrait (794×1123)', width: 794, height: 1123, orientation: 'portrait' },
];

export function StudioPage() {
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [active, setActive] = useState<TemplateItem | null>(null);
  const [elements, setElements] = useState<StudioElement[]>([]);
  const [bgColor, setBgColor] = useState('#FCF8EF');
  const [bgPreviewUrl, setBgPreviewUrl] = useState<string | null>(null);
  const [bgMime, setBgMime] = useState<string | null>(null);
  const [canvasW, setCanvasW] = useState(1200);
  const [canvasH, setCanvasH] = useState(850);
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [history, setHistory] = useState<StudioElement[][]>([]);
  const [future, setFuture] = useState<StudioElement[][]>([]);
  const [zoom, setZoom] = useState(0.6);
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingBg, setUploadingBg] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [creatingPreset, setCreatingPreset] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Dragging state
  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const loadBackgroundBlob = useCallback(async (tpl: TemplateItem | null) => {
    setBgPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setBgMime(tpl?.latest_version?.background_mime || null);
    if (!tpl?.latest_version?.has_background) return;
    try {
      const headers = new Headers();
      const tok = window.localStorage.getItem('owliflow_token');
      if (tok) headers.set('Authorization', `Bearer ${tok}`);
      const res = await fetch(
        `/api/templates/${tpl.id}/background?version_id=${encodeURIComponent(tpl.latest_version.id)}`,
        { headers, credentials: 'include' },
      );
      if (!res.ok) return;
      const blob = await res.blob();
      setBgMime(blob.type || tpl.latest_version.background_mime || null);
      if (blob.type.startsWith('image/')) {
        setBgPreviewUrl(URL.createObjectURL(blob));
      }
    } catch {
      /* ignore preview fetch error */
    }
  }, []);

  const selectTemplate = useCallback(
    (target: TemplateItem | null) => {
      setActive(target);
      if (!target) {
        setElements([]);
        setBgPreviewUrl(null);
        return;
      }
      setElements(target.latest_version?.design_json?.elements || []);
      setBgColor(target.latest_version?.design_json?.backgroundColor || '#FCF8EF');
      setCanvasW(target.width || 1200);
      setCanvasH(target.height || 850);
      setOrientation(target.orientation === 'portrait' ? 'portrait' : 'landscape');
      setSelectedId(null);
      setHistory([]);
      setFuture([]);
      loadBackgroundBlob(target);
    },
    [loadBackgroundBlob],
  );

  const loadTemplates = useCallback(
    async (selectId?: string) => {
      const list = await apiRequest<TemplateItem[]>('/api/templates');
      setTemplates(list);
      const target = selectId ? list.find((t) => t.id === selectId) : list[0];
      if (target) selectTemplate(target);
    },
    [selectTemplate],
  );

  useEffect(() => {
    loadTemplates().catch(() => setError('Could not load templates.'));
  }, [loadTemplates]);

  const pushElements = (next: StudioElement[]) => {
    setHistory((h) => [...h.slice(-25), elements]);
    setFuture([]);
    setElements(next);
  };

  const undo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [elements, ...f]);
    setElements(prev);
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, elements]);
    setElements(next);
  };

  const createTemplate = async () => {
    const name = newName.trim() || `Template ${templates.length + 1}`;
    setError(null);
    try {
      const created = await apiRequest<TemplateItem>('/api/templates', {
        method: 'POST',
        body: JSON.stringify({ name, mode: 'studio', theme: 'gold' }),
      });
      setNewName('');
      await loadTemplates(created.id);
      setMessage(`Created "${created.name}".`);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Could not create template.');
    }
  };

  const usePremadeTemplate = async (preset: PremadeTemplate) => {
    setError(null);
    setCreatingPreset(preset.key);
    try {
      const created = await apiRequest<TemplateItem>('/api/templates', {
        method: 'POST',
        body: JSON.stringify({
          name: preset.name,
          mode: 'studio',
          theme: preset.theme,
          design_json: {
            theme: preset.theme,
            backgroundColor: preset.backgroundColor,
            elements: preset.elements,
          },
          field_mapping: {},
        }),
      });
      await loadTemplates(created.id);
      setShowGallery(false);
      setMessage(`Added premade template "${preset.name}". Drag elements to adjust and click Publish Version.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Could not create template from preset.');
    } finally {
      setCreatingPreset(null);
    }
  };

  /** Upload Your Own Template (PNG/JPG/JPEG/WebP/PDF) — auto-creates a template if none is active! */
  const handleUploadTemplateFile = async (file: File) => {
    setError(null);
    setMessage(null);
    setUploadingBg(true);
    try {
      let target = active;
      if (!target) {
        const cleanName = file.name.replace(/\.[^.]+$/, '') || 'Uploaded Template';
        target = await apiRequest<TemplateItem>('/api/templates', {
          method: 'POST',
          body: JSON.stringify({
            name: cleanName,
            mode: 'upload',
            theme: 'gold',
            design_json: {
              theme: 'gold',
              backgroundColor: '#FFFFFF',
              elements: [
                {
                  id: 'student-name',
                  type: 'text',
                  text: '{{student_name}}',
                  x: 100,
                  y: 320,
                  width: 1000,
                  height: 78,
                  fontSize: 56,
                  fontFamily: 'serif',
                  fontWeight: 'bold',
                  color: '#0B1226',
                  align: 'center',
                },
                {
                  id: 'qr-code',
                  type: 'qr',
                  x: 960,
                  y: 620,
                  width: 130,
                  height: 130,
                },
              ],
            },
          }),
        });
      }

      const fd = new FormData();
      fd.append('file', file);
      const updated = await apiRequest<TemplateItem>(`/api/templates/${target.id}/background`, {
        method: 'POST',
        body: fd,
      });

      setTemplates((ts) => {
        const exists = ts.some((t) => t.id === updated.id);
        return exists ? ts.map((t) => (t.id === updated.id ? updated : t)) : [updated, ...ts];
      });
      selectTemplate(updated);
      setShowGallery(false);
      setMessage(
        file.type === 'application/pdf'
          ? `Uploaded PDF "${file.name}". Position your dynamic fields and click Publish Version.`
          : `Uploaded "${file.name}"! Background is now live on the canvas — drag placeholders into place.`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to upload template file.');
    } finally {
      setUploadingBg(false);
    }
  };

  /** Add transparent PNG signature onto the certificate canvas (and PDF export) */
  const handleAddSignaturePng = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload a PNG or JPG image for the signature (transparent PNG recommended).');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setError('Signature image must be under 1.5 MB.');
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result);
      const id = `sig-${Date.now()}`;
      const sigEl: StudioElement = {
        id,
        type: 'signature',
        src,
        x: 120,
        y: Math.max(80, canvasH - 260),
        width: 240,
        height: 90,
      };
      pushElements([...elements, sigEl]);
      setSelectedId(id);
      setMessage('PNG Signature added! Drag it anywhere on the certificate and click Save Draft / Publish.');
    };
    reader.readAsDataURL(file);
  };

  const saveDraft = async () => {
    if (!active) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await apiRequest<TemplateItem>(`/api/templates/${active.id}/draft`, {
        method: 'PUT',
        body: JSON.stringify({
          name: active.name,
          orientation,
          width: canvasW,
          height: canvasH,
          design_json: {
            theme: active.latest_version?.design_json?.theme || 'gold',
            backgroundColor: bgColor,
            elements,
          },
          field_mapping: {},
        }),
      });
      setActive(updated);
      setTemplates((ts) => ts.map((t) => (t.id === updated.id ? updated : t)));
      setMessage(`Saved draft v${updated.latest_version_number}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to save draft.');
    } finally {
      setSaving(false);
    }
  };

  const publish = async () => {
    if (!active) return;
    await saveDraft();
    try {
      const pub = await apiRequest<TemplateItem>(`/api/templates/${active.id}/publish`, { method: 'POST' });
      setActive(pub);
      setTemplates((ts) => ts.map((t) => (t.id === pub.id ? pub : t)));
      setMessage(`Published immutable v${pub.latest_version?.version_number}!`);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to publish template.');
    }
  };

  const duplicateTemplate = async () => {
    if (!active) return;
    const copy = await apiRequest<TemplateItem>(`/api/templates/${active.id}/duplicate`, { method: 'POST' });
    await loadTemplates(copy.id);
    setMessage(`Duplicated as "${copy.name}".`);
  };

  const deleteTemplate = async (tpl: TemplateItem) => {
    if (!window.confirm(`Delete template "${tpl.name}"? This cannot be undone.`)) return;
    setError(null);
    setMessage(null);
    try {
      await apiRequest(`/api/templates/${tpl.id}`, { method: 'DELETE' });
      const remaining = templates.filter((t) => t.id !== tpl.id);
      setTemplates(remaining);
      if (active?.id === tpl.id) {
        selectTemplate(remaining[0] || null);
      }
      setMessage(`Deleted template "${tpl.name}".`);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Could not delete template.');
    }
  };

  const addElement = (type: 'text' | 'rect' | 'qr', text = 'New Text') => {
    const id = `el-${Date.now()}`;
    const el: StudioElement =
      type === 'qr'
        ? { id, type: 'qr', x: Math.max(40, canvasW - 210), y: Math.max(40, canvasH - 220), width: 140, height: 140 }
        : type === 'rect'
          ? { id, type: 'rect', x: 100, y: 100, width: 280, height: 4, stroke: '#C08A26', strokeWidth: 2, fill: '#C08A26' }
          : {
              id,
              type: 'text',
              text,
              x: Math.round(canvasW / 2 - 260),
              y: 220,
              width: 520,
              height: 46,
              fontSize: 28,
              fontFamily: 'sans',
              fontWeight: 'bold',
              color: '#0B1226',
              align: 'center',
            };
    pushElements([...elements, el]);
    setSelectedId(id);
  };

  const updateSelected = (patch: Partial<StudioElement>) => {
    if (!selectedId) return;
    setElements((els) => els.map((e) => (e.id === selectedId ? { ...e, ...patch } : e)));
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    pushElements(elements.filter((e) => e.id !== selectedId));
    setSelectedId(null);
  };

  const duplicateSelected = () => {
    const el = elements.find((e) => e.id === selectedId);
    if (!el) return;
    const copy: StudioElement = { ...el, id: `el-${Date.now()}`, x: el.x + 24, y: el.y + 24 };
    pushElements([...elements, copy]);
    setSelectedId(copy.id);
  };

  const moveLayer = (dir: 'up' | 'down') => {
    if (!selectedId) return;
    const idx = elements.findIndex((e) => e.id === selectedId);
    if (idx === -1) return;
    const nextIdx = dir === 'up' ? idx + 1 : idx - 1;
    if (nextIdx < 0 || nextIdx >= elements.length) return;
    const copy = [...elements];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    pushElements(copy);
  };

  // Drag handlers
  const startDrag = (e: ReactPointerEvent<HTMLDivElement>, el: StudioElement) => {
    e.stopPropagation();
    setSelectedId(el.id);
    dragRef.current = {
      id: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
    };
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  };

  const onDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) / zoom;
    const dy = (e.clientY - d.startY) / zoom;
    setElements((els) =>
      els.map((el) =>
        el.id === d.id ? { ...el, x: Math.round(d.origX + dx), y: Math.round(d.origY + dy) } : el,
      ),
    );
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const selected = elements.find((e) => e.id === selectedId) || null;

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-gold-700">
            Drag &amp; Drop · PNG Signatures · Upload Own Template
          </p>
          <h1 className="mt-1 font-display text-4xl text-ink-900">Certificate Studio</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-verify-500/40 bg-verify-100/70 px-4 py-2 text-xs font-bold text-verify-700 hover:bg-verify-200/70">
            {uploadingBg ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            Upload Own Template
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUploadTemplateFile(f);
                e.target.value = '';
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => setShowGallery((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/40 bg-gold-100/70 px-4 py-2 text-xs font-bold text-ink-900 hover:bg-gold-200/80"
          >
            <Sparkles className="h-3.5 w-3.5 text-gold-700" />
            {showGallery ? 'Hide Premade' : 'Premade Templates'}
          </button>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New template name"
            className="field py-2 text-xs w-44"
          />
          <button
            type="button"
            onClick={createTemplate}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-4 py-2 text-xs font-bold text-cream-50"
          >
            <Plus className="h-3.5 w-3.5" /> New
          </button>
        </div>
      </div>

      {showGallery || templates.length === 0 ? (
        <div className="rounded-[24px] border border-gold-500/25 bg-white p-5 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-extrabold text-ink-900">
                <Sparkles className="h-4 w-4 text-gold-600" /> Premade Template Gallery
              </h2>
              <p className="mt-0.5 text-xs text-ink-900/55">
                Pick a starter layout or click <strong>Upload Own Template</strong> above to import PNG/JPG/PDF.
              </p>
            </div>
            {templates.length > 0 ? (
              <button
                type="button"
                onClick={() => setShowGallery(false)}
                className="text-xs font-bold text-ink-900/55 hover:text-ink-900"
              >
                Close
              </button>
            ) : null}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PREMADE_TEMPLATES.map((preset) => (
              <div
                key={preset.key}
                className="group overflow-hidden rounded-2xl border border-ink-900/10 bg-cream-50/50 transition hover:border-gold-500/60 hover:shadow-card"
              >
                <div
                  className="relative flex aspect-[1200/850] flex-col items-center justify-center p-5 text-center"
                  style={{
                    backgroundColor: preset.backgroundColor,
                    borderBottom: `3px solid ${preset.accentColor}`,
                  }}
                >
                  <div
                    className="pointer-events-none absolute inset-2.5 rounded-sm border opacity-70"
                    style={{ borderColor: preset.accentColor }}
                  />
                  <span className="font-mono text-[8px] font-bold uppercase tracking-[0.2em]" style={{ color: preset.accentColor }}>
                    {preset.category}
                  </span>
                  <p className="mt-2 font-display text-2xl leading-none" style={{ color: preset.textColor }}>
                    {preset.name}
                  </p>
                  <div className="mt-2 h-0.5 w-16 rounded-full" style={{ backgroundColor: preset.accentColor }} />
                  <p className="mt-2 text-[9px] font-medium opacity-70" style={{ color: preset.textColor }}>
                    {'{{student_name}} · {{event_name}}'}
                  </p>
                  <div
                    className="absolute bottom-3.5 right-3.5 flex h-7 w-7 items-center justify-center rounded border bg-white"
                    style={{ borderColor: preset.accentColor }}
                  >
                    <QrCode className="h-4 w-4 text-ink-900" />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 bg-white p-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-ink-900">{preset.name}</p>
                    <p className="truncate text-[11px] text-ink-900/50">{preset.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={creatingPreset === preset.key}
                    onClick={() => usePremadeTemplate(preset)}
                    className="shrink-0 inline-flex items-center gap-1 rounded-full bg-ink-900 px-3 py-1.5 text-[11px] font-bold text-cream-50 hover:bg-gold-400 hover:text-ink-950 disabled:opacity-50"
                  >
                    {creatingPreset === preset.key ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                    Use
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-berry-500/30 bg-berry-500/10 px-4 py-2.5 text-xs font-bold text-berry-600">{error}</div>
      ) : null}
      {message ? (
        <div className="rounded-xl border border-verify-500/30 bg-verify-100/60 px-4 py-2.5 text-xs font-bold text-verify-700">{message}</div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[260px_1fr_290px]">
        {/* Left: Templates + Elements + Signature */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-ink-900/10 bg-white p-4 shadow-card">
            <h2 className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-900/50">
              <Layers className="h-3.5 w-3.5" /> Template Library
            </h2>
            <div className="mt-3 max-h-60 space-y-1.5 overflow-y-auto pr-1">
              {templates.map((t) => (
                <div
                  key={t.id}
                  className={`flex items-center justify-between gap-1 rounded-xl px-2.5 py-2 text-xs transition ${
                    active?.id === t.id
                      ? 'bg-ink-900 text-cream-50 font-bold'
                      : 'bg-cream-50 text-ink-900/75 hover:bg-cream-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectTemplate(t)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="truncate">{t.name}</div>
                    <div className="mt-0.5 font-mono text-[10px] opacity-65">
                      v{t.latest_version_number} · {t.mode === 'upload' ? 'Uploaded' : 'Studio'} ·{' '}
                      {t.latest_version?.is_published ? 'Published' : 'Draft'}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteTemplate(t);
                    }}
                    title={`Delete ${t.name}`}
                    className={`shrink-0 rounded-lg p-1.5 transition ${
                      active?.id === t.id
                        ? 'text-cream-100/70 hover:bg-white/10 hover:text-berry-400'
                        : 'text-ink-900/40 hover:bg-berry-500/10 hover:text-berry-600'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {templates.length === 0 ? (
                <p className="py-3 text-xs text-ink-900/45">No templates yet.</p>
              ) : null}
            </div>
          </div>

          <div className="rounded-2xl border border-ink-900/10 bg-white p-4 shadow-card">
            <h3 className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-900/50">Add Elements</h3>
            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
              <button type="button" onClick={() => addElement('text')} className="flex flex-col items-center gap-1 rounded-xl border border-ink-900/10 py-2 text-[10px] font-bold hover:bg-cream-50">
                <Type className="h-4 w-4" /> Text
              </button>
              <button type="button" onClick={() => addElement('rect')} className="flex flex-col items-center gap-1 rounded-xl border border-ink-900/10 py-2 text-[10px] font-bold hover:bg-cream-50">
                <Square className="h-4 w-4" /> Shape
              </button>
              <button type="button" onClick={() => addElement('qr')} className="flex flex-col items-center gap-1 rounded-xl border border-ink-900/10 py-2 text-[10px] font-bold hover:bg-cream-50">
                <QrCode className="h-4 w-4" /> QR
              </button>
            </div>

            {/* PNG Signature Upload */}
            <label className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-gold-500/60 bg-gold-100/40 px-3 py-2.5 text-[11px] font-bold text-ink-900 hover:bg-gold-100">
              <PenTool className="h-3.5 w-3.5 text-gold-700" />
              Add PNG Signature
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleAddSignaturePng(f);
                  e.target.value = '';
                }}
              />
            </label>

            <h3 className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-900/50">Dynamic Fields</h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DYNAMIC_FIELDS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => (f === '{{qr_code}}' ? addElement('qr') : addElement('text', f))}
                  className="rounded-lg border border-gold-500/30 bg-gold-100/50 px-2 py-1 font-mono text-[10px] font-medium text-ink-900 hover:bg-gold-200/70"
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Center: Interactive Drag-and-Drop Canvas */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-ink-900/10 bg-white px-4 py-2.5 shadow-card">
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={undo} className="rounded-lg border border-ink-900/10 p-1.5 hover:bg-cream-50" title="Undo">
                <Undo2 className="h-4 w-4" />
              </button>
              <button type="button" onClick={redo} className="rounded-lg border border-ink-900/10 p-1.5 hover:bg-cream-50" title="Redo">
                <Redo2 className="h-4 w-4" />
              </button>
              <span className="ml-2 font-mono text-[11px] text-ink-900/55">{Math.round(zoom * 100)}%</span>
              <input
                type="range"
                min={0.35}
                max={0.95}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-20"
              />
              <span className="ml-2 hidden items-center gap-1 text-[10px] font-semibold text-ink-900/45 sm:inline-flex">
                <Move className="h-3 w-3" /> Drag elements
              </span>
            </div>

            {active ? (
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-ink-900/15 px-3 py-1.5 text-xs font-bold hover:bg-cream-50">
                  <FileImage className="h-3.5 w-3.5" /> Replace BG
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadTemplateFile(f);
                      e.target.value = '';
                    }}
                  />
                </label>
                <button type="button" onClick={duplicateTemplate} className="inline-flex items-center gap-1 rounded-full border border-ink-900/15 px-3 py-1.5 text-xs font-bold hover:bg-cream-50">
                  <Copy className="h-3.5 w-3.5" /> Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => deleteTemplate(active)}
                  className="inline-flex items-center gap-1 rounded-full border border-berry-500/30 px-3 py-1.5 text-xs font-bold text-berry-600 hover:bg-berry-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
                <button
                  type="button"
                  onClick={saveDraft}
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-full border border-ink-900/20 bg-cream-50 px-3.5 py-1.5 text-xs font-bold"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={publish}
                  className="rounded-full bg-gold-400 px-4 py-1.5 text-xs font-bold text-ink-950 hover:bg-gold-300"
                >
                  Publish Version
                </button>
              </div>
            ) : null}
          </div>

          <div className="overflow-auto rounded-2xl border border-ink-900/15 bg-ink-900/[0.06] p-6">
            {active ? (
              <div
                className="relative mx-auto select-none shadow-lift"
                style={{
                  width: canvasW * zoom,
                  height: canvasH * zoom,
                  backgroundColor: bgColor,
                }}
                onClick={() => setSelectedId(null)}
              >
                {/* Live Uploaded Background Image */}
                {bgPreviewUrl ? (
                  <img
                    src={bgPreviewUrl}
                    alt="Uploaded template background"
                    className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                  />
                ) : active.latest_version?.has_background && bgMime === 'application/pdf' ? (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-cream-100/70 text-xs font-bold text-ink-900/60">
                    PDF background attached (rendered cleanly on certificate generation)
                  </div>
                ) : null}

                {elements.map((el) => {
                  const isSel = el.id === selectedId;
                  const fontFam =
                    el.fontFamily === 'serif'
                      ? '"Instrument Serif", Georgia, serif'
                      : el.fontFamily === 'mono'
                        ? '"JetBrains Mono", monospace'
                        : '"Plus Jakarta Sans", system-ui, sans-serif';
                  return (
                    <div
                      key={el.id}
                      onPointerDown={(e) => startDrag(e, el)}
                      onPointerMove={onDrag}
                      onPointerUp={endDrag}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        position: 'absolute',
                        left: el.x * zoom,
                        top: el.y * zoom,
                        width: el.width * zoom,
                        height: el.height * zoom,
                        outline: isSel ? '2px solid #f2ae2e' : '1px dashed rgba(11,18,38,0.14)',
                        cursor: 'grab',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent:
                          el.align === 'left' ? 'flex-start' : el.align === 'right' ? 'flex-end' : 'center',
                        fontFamily: fontFam,
                        fontSize: (el.fontSize || 20) * zoom,
                        fontWeight: el.fontWeight || 'normal',
                        fontStyle: el.fontStyle || 'normal',
                        color: el.color || '#0B1226',
                        backgroundColor: el.type === 'qr' ? '#ffffff' : el.fill || 'transparent',
                        border:
                          el.type === 'rect'
                            ? `${Math.max(1, (el.strokeWidth || 2) * zoom)}px solid ${el.stroke || '#C08A26'}`
                            : el.type === 'qr'
                              ? '1px solid #C08A26'
                              : 'none',
                        overflow: 'hidden',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {el.type === 'qr' ? (
                        <QrCode style={{ width: '74%', height: '74%' }} className="text-ink-900" />
                      ) : el.type === 'signature' || el.type === 'image' ? (
                        <img
                          src={el.src}
                          alt="PNG Signature"
                          draggable={false}
                          className="pointer-events-none h-full w-full object-contain"
                        />
                      ) : el.type === 'text' ? (
                        el.text
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-24 text-center text-sm text-ink-900/50">
                Select a premade template, click New, or click <strong>Upload Own Template</strong> above.
              </div>
            )}
          </div>
        </div>

        {/* Right: Flexible Inspector */}
        <div className="space-y-3 rounded-2xl border border-ink-900/10 bg-white p-4 shadow-card">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-900/50">Canvas &amp; Inspector</h2>

          <label className="block text-xs">
            <span className="font-bold text-ink-900/65">Page Size / Orientation</span>
            <select
              value={`${canvasW}x${canvasH}`}
              onChange={(e) => {
                const preset = SIZE_PRESETS.find((p) => `${p.width}x${p.height}` === e.target.value);
                if (preset) {
                  setCanvasW(preset.width);
                  setCanvasH(preset.height);
                  setOrientation(preset.orientation as 'landscape' | 'portrait');
                }
              }}
              className="field mt-1 py-1.5 text-xs"
            >
              {SIZE_PRESETS.map((p) => (
                <option key={p.label} value={`${p.width}x${p.height}`}>{p.label}</option>
              ))}
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-bold text-ink-900/65">Canvas Background Color</span>
            <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="mt-1 h-9 w-full rounded-lg border" />
          </label>

          {selected ? (
            <div className="space-y-3 border-t border-ink-900/10 pt-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase text-gold-700">{selected.type}</span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => moveLayer('up')} title="Bring forward" className="rounded border p-1 hover:bg-cream-50">
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button type="button" onClick={() => moveLayer('down')} title="Send backward" className="rounded border p-1 hover:bg-cream-50">
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button type="button" onClick={duplicateSelected} title="Duplicate element" className="rounded border p-1 hover:bg-cream-50">
                    <Copy className="h-3 w-3" />
                  </button>
                  <button type="button" onClick={deleteSelected} title="Delete element" className="rounded border border-berry-500/30 p-1 text-berry-600 hover:bg-berry-500/10">
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>

              {selected.type === 'text' ? (
                <>
                  <label className="block">
                    <span className="font-bold text-ink-900/65">Text / Placeholder</span>
                    <input value={selected.text || ''} onChange={(e) => updateSelected({ text: e.target.value })} className="field mt-1 py-1.5 text-xs" />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label>
                      <span className="font-bold text-ink-900/65">Font Family</span>
                      <select
                        value={selected.fontFamily || 'sans'}
                        onChange={(e) => updateSelected({ fontFamily: e.target.value as 'sans' | 'serif' | 'mono' })}
                        className="field mt-1 py-1.5 text-xs"
                      >
                        <option value="sans">Sans</option>
                        <option value="serif">Serif</option>
                        <option value="mono">Mono</option>
                      </select>
                    </label>
                    <label>
                      <span className="font-bold text-ink-900/65">Font Size</span>
                      <input type="number" value={selected.fontSize || 24} onChange={(e) => updateSelected({ fontSize: Number(e.target.value) })} className="field mt-1 py-1.5 text-xs" />
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateSelected({ fontWeight: selected.fontWeight === 'bold' ? 'normal' : 'bold' })
                      }
                      className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 font-bold ${
                        selected.fontWeight === 'bold' ? 'bg-ink-900 text-cream-50' : 'bg-white'
                      }`}
                    >
                      <Bold className="h-3.5 w-3.5" /> Bold
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelected({ fontStyle: selected.fontStyle === 'italic' ? 'normal' : 'italic' })
                      }
                      className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 font-bold ${
                        selected.fontStyle === 'italic' ? 'bg-ink-900 text-cream-50' : 'bg-white'
                      }`}
                    >
                      <Italic className="h-3.5 w-3.5" /> Italic
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label>
                      <span className="font-bold text-ink-900/65">Text Color</span>
                      <input type="color" value={selected.color || '#0B1226'} onChange={(e) => updateSelected({ color: e.target.value })} className="mt-1 h-8 w-full rounded border" />
                    </label>
                    <label>
                      <span className="font-bold text-ink-900/65">Align</span>
                      <select value={selected.align || 'center'} onChange={(e) => updateSelected({ align: e.target.value as 'left' | 'center' | 'right' })} className="field mt-1 py-1.5 text-xs">
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </label>
                  </div>
                </>
              ) : null}

              {selected.type === 'rect' ? (
                <div className="grid grid-cols-2 gap-2">
                  <label>
                    <span className="font-bold text-ink-900/65">Border Color</span>
                    <input type="color" value={selected.stroke || '#C08A26'} onChange={(e) => updateSelected({ stroke: e.target.value })} className="mt-1 h-8 w-full rounded border" />
                  </label>
                  <label>
                    <span className="font-bold text-ink-900/65">Fill Color</span>
                    <input type="color" value={selected.fill || '#FFFFFF'} onChange={(e) => updateSelected({ fill: e.target.value })} className="mt-1 h-8 w-full rounded border" />
                  </label>
                  <label className="col-span-2">
                    <span className="font-bold text-ink-900/65">Border Width</span>
                    <input type="number" min={0} max={20} value={selected.strokeWidth ?? 2} onChange={(e) => updateSelected({ strokeWidth: Number(e.target.value) })} className="field mt-1 py-1.5 text-xs" />
                  </label>
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className="font-bold text-ink-900/65">X</span>
                  <input type="number" value={Math.round(selected.x)} onChange={(e) => updateSelected({ x: Number(e.target.value) })} className="field mt-1 py-1.5 text-xs" />
                </label>
                <label>
                  <span className="font-bold text-ink-900/65">Y</span>
                  <input type="number" value={Math.round(selected.y)} onChange={(e) => updateSelected({ y: Number(e.target.value) })} className="field mt-1 py-1.5 text-xs" />
                </label>
                <label>
                  <span className="font-bold text-ink-900/65">Width</span>
                  <input type="number" value={Math.round(selected.width)} onChange={(e) => updateSelected({ width: Number(e.target.value) })} className="field mt-1 py-1.5 text-xs" />
                </label>
                <label>
                  <span className="font-bold text-ink-900/65">Height</span>
                  <input type="number" value={Math.round(selected.height)} onChange={(e) => updateSelected({ height: Number(e.target.value) })} className="field mt-1 py-1.5 text-xs" />
                </label>
              </div>
            </div>
          ) : (
            <p className="border-t border-ink-900/10 pt-3 text-xs text-ink-900/45">
              Click or drag any element on the canvas to reposition and customize it.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
