import { useCallback, useEffect, useState } from 'react';
import { Download, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { apiRequest, ApiError, downloadFile } from '../../lib/api';

interface EventItem {
  id: string;
  name: string;
}

interface Participant {
  id: string;
  student_name: string;
  email: string | null;
  college_name: string | null;
  achievement: string | null;
  external_id: string | null;
  status: string;
}

interface ImportPreview {
  import_id: string;
  filename: string;
  headers: string[];
  suggested_mapping: Record<string, string>;
  total_rows: number;
  sample_rows: Record<string, string>[];
}

interface ImportResult {
  import_id: string;
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  duplicate_rows: number;
  has_error_report: boolean;
}

interface ImportHistoryItem {
  id: string;
  filename: string;
  status: string;
  duplicate_key: string;
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  duplicate_rows: number;
  has_error_report: boolean;
  created_at: string;
}

const TARGET_FIELDS = [
  'student_name',
  'email',
  'college_name',
  'achievement',
  'course_name',
  'completion_date',
  'external_id',
];

export function ParticipantsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventId, setEventId] = useState('');
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [history, setHistory] = useState<ImportHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [duplicateKey, setDuplicateKey] = useState('email');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    apiRequest<EventItem[]>('/api/events').then((evs) => {
      setEvents(evs);
      if (evs[0]) setEventId(evs[0].id);
    });
  }, []);

  const loadData = useCallback(async () => {
    if (!eventId) return;
    setLoading(true);
    try {
      const [pRes, hRes] = await Promise.all([
        apiRequest<{ total: number; items: Participant[] }>(
          `/api/participants?event_id=${encodeURIComponent(eventId)}&search=${encodeURIComponent(search)}`,
        ),
        apiRequest<ImportHistoryItem[]>(`/api/participants/imports/history?event_id=${encodeURIComponent(eventId)}`),
      ]);
      setParticipants(pRes.items);
      setTotal(pRes.total);
      setHistory(hRes);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to load participants.');
    } finally {
      setLoading(false);
    }
  }, [eventId, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFile = async (file: File) => {
    if (!eventId) {
      setError('Please select an event first.');
      return;
    }
    setError(null);
    setResult(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('event_id', eventId);
      fd.append('file', file);
      const data = await apiRequest<ImportPreview>('/api/participants/import/preview', {
        method: 'POST',
        body: fd,
      });
      setPreview(data);
      setMapping(data.suggested_mapping);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to parse file.');
    } finally {
      setUploading(false);
    }
  };

  const handleConfirm = async () => {
    if (!preview) return;
    setError(null);
    setConfirming(true);
    try {
      const res = await apiRequest<ImportResult>('/api/participants/import/confirm', {
        method: 'POST',
        body: JSON.stringify({
          import_id: preview.import_id,
          column_mapping: mapping,
          duplicate_key: duplicateKey,
        }),
      });
      setResult(res);
      setPreview(null);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to import participants.');
    } finally {
      setConfirming(false);
    }
  };

  const removeParticipant = async (id: string) => {
    await apiRequest(`/api/participants/${id}`, { method: 'DELETE' });
    await loadData();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-gold-700">CSV / XLSX Import Engine</p>
          <h1 className="mt-1 font-display text-4xl text-ink-900">Participants &amp; Imports</h1>
        </div>
        <select value={eventId} onChange={(e) => setEventId(e.target.value)} className="field sm:w-72">
          {events.length === 0 ? <option value="">Create an event first</option> : null}
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>{ev.name}</option>
          ))}
        </select>
      </div>

      {error ? (
        <div className="rounded-xl border border-berry-500/30 bg-berry-500/10 px-4 py-3 text-sm font-medium text-berry-600">
          {error}
        </div>
      ) : null}

      {/* Upload Box */}
      <div className="rounded-[24px] border border-ink-900/10 bg-white p-6 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-ink-900">Import CSV or XLSX</h2>
            <p className="mt-0.5 text-xs text-ink-900/55">
              Automatic column mapping, validation, configurable duplicate rules, and error reports. Invalid rows are
              never silently discarded.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-bold text-cream-50 hover:bg-ink-800">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
            Upload CSV / XLSX
            <input
              type="file"
              accept=".csv,.xlsx"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {/* Mapping Preview */}
        {preview ? (
          <div className="mt-6 space-y-4 rounded-2xl border border-gold-500/30 bg-gold-100/30 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-extrabold text-ink-900">
                Preview: {preview.filename} ({preview.total_rows} rows detected)
              </p>
              <select
                value={duplicateKey}
                onChange={(e) => setDuplicateKey(e.target.value)}
                className="rounded-xl border border-ink-900/15 bg-white px-3 py-1.5 text-xs font-bold"
              >
                <option value="email">Duplicate rule: Email</option>
                <option value="external_id">Duplicate rule: External ID</option>
                <option value="email_and_external_id">Duplicate rule: Email + External ID</option>
                <option value="none">Duplicate rule: Allow all</option>
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {TARGET_FIELDS.map((tf) => (
                <label key={tf} className="block">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-900/55">
                    {tf} {tf === 'student_name' ? '*' : ''}
                  </span>
                  <select
                    value={mapping[tf] || ''}
                    onChange={(e) => setMapping((m) => ({ ...m, [tf]: e.target.value }))}
                    className="field mt-1 py-2 text-xs"
                  >
                    <option value="">— Not mapped —</option>
                    {preview.headers.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="rounded-full border border-ink-900/15 bg-white px-4 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={confirming}
                className="inline-flex items-center gap-1.5 rounded-full bg-verify-600 px-5 py-2 text-xs font-bold text-white hover:bg-verify-700"
              >
                {confirming ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Validate &amp; Import {preview.total_rows} Rows
              </button>
            </div>
          </div>
        ) : null}

        {/* Import Result Summary */}
        {result ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-verify-500/30 bg-verify-100/50 p-4">
            <div className="flex flex-wrap gap-4 text-xs font-bold">
              <span>Total: {result.total_rows}</span>
              <span className="text-verify-700">Valid: {result.valid_rows}</span>
              <span className="text-berry-600">Invalid: {result.invalid_rows}</span>
              <span className="text-gold-700">Duplicate: {result.duplicate_rows}</span>
            </div>
            {result.has_error_report ? (
              <button
                type="button"
                onClick={() =>
                  downloadFile(`/api/participants/imports/${result.import_id}/errors`, 'import-errors.csv')
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-3.5 py-1.5 text-xs font-bold text-cream-50"
              >
                <Download className="h-3.5 w-3.5" /> Download Error Report
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Participants Table */}
      <div className="rounded-[24px] border border-ink-900/10 bg-white shadow-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-900/10 p-5 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-extrabold text-ink-900">Participants ({total})</h2>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, college..."
            className="field py-2 text-xs sm:w-64"
          />
        </div>
        {loading ? (
          <div className="flex justify-center p-10"><Loader2 className="h-6 w-6 animate-spin text-gold-600" /></div>
        ) : participants.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-900/50">No participants in this event yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink-900/10 bg-cream-50 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink-900/50">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">College</th>
                  <th className="px-5 py-3">Achievement</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-900/[0.06]">
                {participants.map((p) => (
                  <tr key={p.id} className="hover:bg-cream-50/50">
                    <td className="px-5 py-3 font-bold">{p.student_name}</td>
                    <td className="px-5 py-3 text-xs text-ink-900/70">{p.email || '—'}</td>
                    <td className="px-5 py-3 text-xs text-ink-900/70">{p.college_name || '—'}</td>
                    <td className="px-5 py-3 text-xs text-ink-900/70">{p.achievement || '—'}</td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => removeParticipant(p.id)}
                        className="rounded-lg p-1.5 text-berry-600 hover:bg-berry-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Import History */}
      {history.length > 0 ? (
        <div className="rounded-[24px] border border-ink-900/10 bg-white p-5 shadow-card">
          <h3 className="text-sm font-extrabold text-ink-900">Import History</h3>
          <div className="mt-3 space-y-2">
            {history.map((h) => (
              <div
                key={h.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-900/[0.07] bg-cream-50/60 px-4 py-2.5 text-xs"
              >
                <span className="font-bold">{h.filename}</span>
                <span className="font-mono text-ink-900/60">
                  Total {h.total_rows} · Valid {h.valid_rows} · Invalid {h.invalid_rows} · Dup {h.duplicate_rows}
                </span>
                {h.has_error_report ? (
                  <button
                    type="button"
                    onClick={() => downloadFile(`/api/participants/imports/${h.id}/errors`, `errors-${h.id.slice(0, 8)}.csv`)}
                    className="font-bold text-gold-700 hover:underline"
                  >
                    Error CSV
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
