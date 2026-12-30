import { useCallback, useEffect, useState } from 'react';
import { Loader2, Pause, Play, Square } from 'lucide-react';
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

export function GenerationPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [eventId, setEventId] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [starting, setStarting] = useState(false);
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

  const startJob = async () => {
    setError(null);
    setStarting(true);
    try {
      await apiRequest('/api/generation/jobs', {
        method: 'POST',
        body: JSON.stringify({ event_id: eventId, template_id: templateId }),
      });
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to start generation job.');
    } finally {
      setStarting(false);
    }
  };

  const control = async (jobId: string, action: 'pause' | 'resume' | 'cancel') => {
    await apiRequest(`/api/generation/jobs/${jobId}/${action}`, { method: 'POST' });
    await loadAll();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-gold-700">Background Worker Engine</p>
        <h1 className="mt-1 font-display text-4xl text-ink-900">Generation Jobs</h1>
      </div>

      {error ? (
        <div className="rounded-xl border border-berry-500/30 bg-berry-500/10 px-4 py-3 text-sm font-medium text-berry-600">{error}</div>
      ) : null}

      <div className="rounded-[24px] border border-ink-900/10 bg-white p-6 shadow-card">
        <h2 className="text-base font-extrabold text-ink-900">Start Bulk Certificate Generation</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <select value={eventId} onChange={(e) => setEventId(e.target.value)} className="field">
            {events.map((e) => (
              <option key={e.id} value={e.id}>{e.name} ({e.participant_count} participants)</option>
            ))}
          </select>
          <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className="field">
            {templates.map((t) => (
              <option key={t.id} value={t.id}>{t.name} (v{t.latest_version_number})</option>
            ))}
          </select>
          <button
            type="button"
            onClick={startJob}
            disabled={starting || !eventId || !templateId}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-bold text-cream-50 disabled:opacity-50"
          >
            {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Queue Background Job
          </button>
        </div>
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
