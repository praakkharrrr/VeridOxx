import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, Loader2, Pause, Play, Plus, Square, Trash2, UserPlus, Users } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';

interface EventItem {
  id: string;
  name: string;
  participant_count: number;
}
interface TemplateItem {
  id: string;
  name: string;
  latest_version_number: number;
}
interface ParticipantItem {
  id: string;
  student_name: string;
  email: string | null;
  achievement: string | null;
}
interface ManualRow {
  student_name: string;
  email: string;
  achievement: string;
}
interface JobItem {
  id: string;
  event_id: string;
  status: string;
  total_count: number;
  processed_count: number;
  success_count: number;
  failure_count: number;
  error_summary: { name?: string; error?: string }[];
  created_at: string;
}

type GenerationMode = 'manual' | 'select' | 'bulk';

const EMPTY_ROW: ManualRow = { student_name: '', email: '', achievement: '' };

export function GenerationPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [eventId, setEventId] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [mode, setMode] = useState<GenerationMode>('manual');
  const [manualRows, setManualRows] = useState<ManualRow[]>([{ ...EMPTY_ROW }]);
  const [participants, setParticipants] = useState<ParticipantItem[]>([]);
  const [participantSearch, setParticipantSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);
  const [starting, setStarting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [evs, tpls, js] = await Promise.all([
      apiRequest<EventItem[]>('/api/events'),
      apiRequest<TemplateItem[]>('/api/templates'),
      apiRequest<JobItem[]>('/api/generation/jobs'),
    ]);
    setEvents(evs);
    setTemplates(tpls);
    setJobs(js);
    if (!eventId && evs[0]) setEventId(evs[0].id);
    if (!templateId && tpls[0]) setTemplateId(tpls[0].id);
  }, [eventId, templateId]);

  useEffect(() => {
    loadAll().catch(() => null);
    const t = window.setInterval(() => {
      apiRequest<JobItem[]>('/api/generation/jobs').then(setJobs).catch(() => null);
    }, 2000);
    return () => window.clearInterval(t);
  }, [loadAll]);

  useEffect(() => {
    if (mode !== 'select' || !eventId) return;
    let active = true;
    setLoadingParticipants(true);
    apiRequest<{ items: ParticipantItem[] }>(
      `/api/participants?event_id=${encodeURIComponent(eventId)}&search=${encodeURIComponent(participantSearch)}`,
    )
      .then((res) => {
        if (active) setParticipants(res.items || []);
      })
      .catch(() => {
        if (active) setParticipants([]);
      })
      .finally(() => {
        if (active) setLoadingParticipants(false);
      });
    return () => {
      active = false;
    };
  }, [mode, eventId, participantSearch]);

  useEffect(() => {
    setSelectedIds([]);
  }, [eventId]);

  const updateRow = (idx: number, field: keyof ManualRow, value: string) => {
    setManualRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  };

  const addRow = () => setManualRows((prev) => [...prev, { ...EMPTY_ROW }]);

  const removeRow = (idx: number) => {
    setManualRows((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const toggleParticipant = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const startBulkJob = async () => {
    setError(null);
    setNotice(null);
    setStarting(true);
    try {
      await apiRequest('/api/generation/jobs', {
        method: 'POST',
        body: JSON.stringify({ event_id: eventId, template_id: templateId }),
      });
      setNotice('Bulk generation job queued.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to start generation job.');
    } finally {
      setStarting(false);
    }
  };

  const startManualGeneration = async () => {
    setError(null);
    setNotice(null);
    const cleaned = manualRows
      .map((r) => ({
        student_name: r.student_name.trim(),
        email: r.email.trim(),
        achievement: r.achievement.trim(),
      }))
      .filter((r) => r.student_name.length > 0);

    if (cleaned.length === 0) {
      setError('Enter at least one recipient name.');
      return;
    }

    setStarting(true);
    try {
      const createdIds: string[] = [];
      for (const row of cleaned) {
        const created = await apiRequest<{ id: string }>('/api/participants', {
          method: 'POST',
          body: JSON.stringify({
            event_id: eventId,
            student_name: row.student_name,
            email: row.email || null,
            achievement: row.achievement || null,
          }),
        });
        createdIds.push(created.id);
      }

      await apiRequest('/api/generation/jobs', {
        method: 'POST',
        body: JSON.stringify({
          event_id: eventId,
          template_id: templateId,
          participant_ids: createdIds,
        }),
      });
      setManualRows([{ ...EMPTY_ROW }]);
      setNotice(`Queued ${createdIds.length} manual certificate${createdIds.length === 1 ? '' : 's'}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to generate manual certificates.');
    } finally {
      setStarting(false);
    }
  };

  const startSelectedGeneration = async () => {
    setError(null);
    setNotice(null);
    if (selectedIds.length === 0) {
      setError('Select at least one participant.');
      return;
    }
    setStarting(true);
    try {
      await apiRequest('/api/generation/jobs', {
        method: 'POST',
        body: JSON.stringify({
          event_id: eventId,
          template_id: templateId,
          participant_ids: selectedIds,
        }),
      });
      setNotice(`Queued ${selectedIds.length} selected certificate${selectedIds.length === 1 ? '' : 's'}.`);
      setSelectedIds([]);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to generate selected certificates.');
    } finally {
      setStarting(false);
    }
  };

  const control = async (jobId: string, action: 'pause' | 'resume' | 'cancel') => {
    await apiRequest(`/api/generation/jobs/${jobId}/${action}`, { method: 'POST' });
    await loadAll();
  };

  const filledManualCount = manualRows.filter((r) => r.student_name.trim().length > 0).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-gold-700">Background Worker Engine</p>
        <h1 className="mt-1 font-display text-3xl text-ink-900 sm:text-4xl">Generation Jobs</h1>
      </div>

      {notice ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-verify-500/30 bg-verify-100/60 px-4 py-3 text-sm font-medium text-verify-700">
          <span>{notice}</span>
          <Link to="/app/library" className="font-bold underline">
            Open Library ↗
          </Link>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-berry-500/30 bg-berry-500/10 px-4 py-3 text-sm font-medium text-berry-600">{error}</div>
      ) : null}

      <div className="rounded-[24px] border border-ink-900/10 bg-white p-4 shadow-card sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-extrabold text-ink-900">Generate Certificates</h2>
          <div className="flex flex-wrap gap-1.5 rounded-full bg-cream-100 p-1">
            <button
              type="button"
              onClick={() => setMode('manual')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                mode === 'manual' ? 'bg-ink-900 text-cream-50' : 'text-ink-900/70 hover:text-ink-900'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" /> Manual (1 or few)
            </button>
            <button
              type="button"
              onClick={() => setMode('select')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                mode === 'select' ? 'bg-ink-900 text-cream-50' : 'text-ink-900/70 hover:text-ink-900'
              }`}
            >
              <CheckSquare className="h-3.5 w-3.5" /> Pick Selected
            </button>
            <button
              type="button"
              onClick={() => setMode('bulk')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                mode === 'bulk' ? 'bg-ink-900 text-cream-50' : 'text-ink-900/70 hover:text-ink-900'
              }`}
            >
              <Users className="h-3.5 w-3.5" /> Bulk (All)
            </button>
          </div>
        </div>

        {/* Shared Event & Template selectors */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="field-label">Event</label>
            <select value={eventId} onChange={(e) => setEventId(e.target.value)} className="field">
              {events.map((e) => (
                <option key={e.id} value={e.id}>{e.name} ({e.participant_count} participants)</option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">Template</label>
            <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className="field">
              {templates.map((t) => (
                <option key={t.id} value={t.id}>{t.name} (v{t.latest_version_number})</option>
              ))}
            </select>
          </div>
        </div>

        {/* Mode 1: Manual entry */}
        {mode === 'manual' ? (
          <div className="mt-5 space-y-3">
            <p className="text-xs text-ink-900/60">
              Type in one or a few recipients to generate their certificates immediately without uploading a CSV/Excel file.
            </p>
            <div className="space-y-2.5">
              {manualRows.map((row, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-[1.4fr_1.2fr_1fr_auto]">
                  <input
                    value={row.student_name}
                    onChange={(e) => updateRow(idx, 'student_name', e.target.value)}
                    placeholder="Full name *"
                    className="field"
                  />
                  <input
                    type="email"
                    value={row.email}
                    onChange={(e) => updateRow(idx, 'email', e.target.value)}
                    placeholder="Email (optional)"
                    className="field"
                  />
                  <input
                    value={row.achievement}
                    onChange={(e) => updateRow(idx, 'achievement', e.target.value)}
                    placeholder="Achievement / Role (optional)"
                    className="field"
                  />
                  <button
                    type="button"
                    onClick={() => removeRow(idx)}
                    disabled={manualRows.length === 1}
                    title="Remove row"
                    className="inline-flex h-11 items-center justify-center rounded-xl border border-ink-900/15 px-3 text-ink-900/50 hover:bg-berry-500/10 hover:text-berry-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={addRow}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-ink-900/15 px-4 py-2 text-xs font-bold text-ink-900 hover:bg-cream-50"
              >
                <Plus className="h-3.5 w-3.5" /> Add Another Recipient
              </button>
              <button
                type="button"
                onClick={startManualGeneration}
                disabled={starting || !eventId || !templateId || filledManualCount === 0}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-bold text-cream-50 disabled:opacity-50"
              >
                {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                Generate {filledManualCount || ''} Certificate{filledManualCount === 1 ? '' : 's'}
              </button>
            </div>
          </div>
        ) : null}

        {/* Mode 2: Pick selected existing participants */}
        {mode === 'select' ? (
          <div className="mt-5 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <input
                value={participantSearch}
                onChange={(e) => setParticipantSearch(e.target.value)}
                placeholder="Search existing participants..."
                className="field sm:w-72"
              />
              <button
                type="button"
                onClick={startSelectedGeneration}
                disabled={starting || !eventId || !templateId || selectedIds.length === 0}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-bold text-cream-50 disabled:opacity-50"
              >
                {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                Generate {selectedIds.length} Selected
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto rounded-2xl border border-ink-900/10 bg-cream-50/40 divide-y divide-ink-900/[0.06]">
              {loadingParticipants ? (
                <div className="flex justify-center p-6">
                  <Loader2 className="h-5 w-5 animate-spin text-gold-600" />
                </div>
              ) : participants.length === 0 ? (
                <div className="p-6 text-center text-xs text-ink-900/50">No participants found for this event.</div>
              ) : (
                participants.map((p) => {
                  const checked = selectedIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className="flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm hover:bg-cream-100/60"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleParticipant(p.id)}
                        className="h-4 w-4 rounded accent-ink-900"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-ink-900">{p.student_name}</p>
                        <p className="truncate text-xs text-ink-900/55">
                          {[p.email, p.achievement].filter(Boolean).join(' · ') || 'No extra details'}
                        </p>
                      </div>
                    </label>
                  );
                })
              )}
            </div>
          </div>
        ) : null}

        {/* Mode 3: Bulk all participants */}
        {mode === 'bulk' ? (
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-ink-900/60">
              Queue certificates for all valid participants imported into the selected event.
            </p>
            <button
              type="button"
              onClick={startBulkJob}
              disabled={starting || !eventId || !templateId}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-bold text-cream-50 disabled:opacity-50"
            >
              {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              Queue Background Job
            </button>
          </div>
        ) : null}
      </div>

      <div className="space-y-3">
        {jobs.map((j) => {
          const pct = j.total_count > 0 ? Math.round((j.processed_count / j.total_count) * 100) : 0;
          return (
            <div key={j.id} className="rounded-2xl border border-ink-900/10 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-ink-900">{j.id.slice(0, 8)}</span>
                  <span className="ml-2 rounded-full bg-cream-100 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-ink-900/75">
                    {j.status}
                  </span>
                </div>
                <div className="flex gap-2">
                  {j.status === 'running' ? (
                    <button type="button" onClick={() => control(j.id, 'pause')} className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold">
                      <Pause className="h-3.5 w-3.5" /> Pause
                    </button>
                  ) : null}
                  {j.status === 'paused' || j.status === 'failed' ? (
                    <button type="button" onClick={() => control(j.id, 'resume')} className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold">
                      <Play className="h-3.5 w-3.5" /> Resume
                    </button>
                  ) : null}
                  {j.status === 'running' || j.status === 'queued' ? (
                    <button type="button" onClick={() => control(j.id, 'cancel')} className="inline-flex items-center gap-1 rounded-lg border border-berry-500/30 px-2.5 py-1 text-xs font-bold text-berry-600">
                      <Square className="h-3.5 w-3.5" /> Cancel
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-cream-100">
                <div className="h-full rounded-full bg-verify-500 transition-all" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-2 flex flex-wrap gap-4 font-mono text-[11px] text-ink-900/60">
                <span>Progress: {j.processed_count}/{j.total_count} ({pct}%)</span>
                <span className="text-verify-700">Success: {j.success_count}</span>
                <span className="text-berry-600">Failed: {j.failure_count}</span>
              </div>
            </div>
          );
        })}
        {jobs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-ink-900/15 bg-white p-10 text-center text-sm text-ink-900/50">
            No generation jobs yet.
          </div>
        ) : null}
      </div>
    </div>
  );
}
