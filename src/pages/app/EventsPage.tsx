import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Archive, CalendarDays, Loader2, Plus, Trash2 } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import { useAuth } from '../../lib/auth';

interface EventItem {
  id: string;
  name: string;
  category: string;
  certificate_type: string;
  event_date: string | null;
  completion_date: string | null;
  issuer_name: string | null;
  signatory_name: string | null;
  signatory_title: string | null;
  archived: boolean;
  participant_count: number;
  certificate_count: number;
}

const CATEGORIES = ['hackathon', 'workshop', 'webinar', 'competition', 'fest', 'seminar', 'conference', 'training', 'custom'];
const CERT_TYPES = ['participation', 'winner', 'runner-up', 'appreciation', 'volunteer', 'speaker', 'organizer', 'custom'];

export function EventsPage() {
  const { org } = useAuth();
  const canEdit = org?.role !== 'viewer';
  const isAdmin = org?.role === 'owner' || org?.role === 'admin';

  const [events, setEvents] = useState<EventItem[]>([]);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('hackathon');
  const [certType, setCertType] = useState('participation');
  const [eventDate, setEventDate] = useState('');
  const [signatoryName, setSignatoryName] = useState('');
  const [signatoryTitle, setSignatoryTitle] = useState('');
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<EventItem[]>(`/api/events?include_archived=${includeArchived}`);
      setEvents(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, [includeArchived]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      await apiRequest('/api/events', {
        method: 'POST',
        body: JSON.stringify({
          name,
          category,
          certificate_type: certType,
          event_date: eventDate || null,
          signatory_name: signatoryName || null,
          signatory_title: signatoryTitle || null,
        }),
      });
      setName('');
      setSignatoryName('');
      setSignatoryTitle('');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Could not create event.');
    } finally {
      setCreating(false);
    }
  };

  const toggleArchive = async (ev: EventItem) => {
    try {
      await apiRequest(`/api/events/${ev.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ archived: !ev.archived }),
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to update event.');
    }
  };

  const remove = async (ev: EventItem) => {
    if (!window.confirm(`Delete "${ev.name}" and all related records?`)) return;
    try {
      await apiRequest(`/api/events/${ev.id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to delete event.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-gold-700">Event Management</p>
          <h1 className="mt-1 font-display text-4xl text-ink-900">Events</h1>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-bold text-ink-900/65">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => setIncludeArchived(e.target.checked)}
            className="h-4 w-4 rounded"
          />
          Show archived
        </label>
      </div>

      {error ? (
        <div className="rounded-xl border border-berry-500/30 bg-berry-500/10 px-4 py-3 text-sm font-medium text-berry-600">
          {error}
        </div>
      ) : null}

      {canEdit ? (
        <form onSubmit={handleCreate} className="rounded-[24px] border border-ink-900/10 bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-ink-900">
            <Plus className="h-4 w-4 text-gold-600" /> Create Event
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Event name (e.g. HackFest 2026)"
              className="field"
            />
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="field capitalize">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select value={certType} onChange={(e) => setCertType(e.target.value)} className="field capitalize">
              {CERT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="field"
            />
            <input
              value={signatoryName}
              onChange={(e) => setSignatoryName(e.target.value)}
              placeholder="Signatory name (optional)"
              className="field"
            />
            <input
              value={signatoryTitle}
              onChange={(e) => setSignatoryTitle(e.target.value)}
              placeholder="Signatory title (optional)"
              className="field"
            />
          </div>
          <button
            type="submit"
            disabled={creating}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-bold text-cream-50 hover:bg-ink-800 disabled:opacity-50"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Create Event
          </button>
        </form>
      ) : null}

      <div className="rounded-[24px] border border-ink-900/10 bg-white shadow-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="h-6 w-6 animate-spin text-gold-600" />
          </div>
        ) : events.length === 0 ? (
          <div className="p-12 text-center text-sm text-ink-900/55">
            <CalendarDays className="mx-auto mb-2 h-8 w-8 text-ink-900/30" />
            No events found. Create one above to get started.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink-900/10 bg-cream-50 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink-900/50">
                <tr>
                  <th className="px-5 py-3.5">Event</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Participants</th>
                  <th className="px-5 py-3.5">Certificates</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-900/[0.06]">
                {events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-cream-50/60">
                    <td className="px-5 py-3.5 font-bold text-ink-900">
                      {ev.name}
                      {ev.archived ? (
                        <span className="ml-2 rounded-full bg-ink-900/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-ink-900/60">
                          Archived
                        </span>
                      ) : null}
                    </td>
                    <td className="px-5 py-3.5 capitalize text-ink-900/70">{ev.category}</td>
                    <td className="px-5 py-3.5 capitalize text-ink-900/70">{ev.certificate_type}</td>
                    <td className="px-5 py-3.5 font-mono text-xs">{ev.participant_count}</td>
                    <td className="px-5 py-3.5 font-mono text-xs">{ev.certificate_count}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        {canEdit ? (
                          <button
                            type="button"
                            onClick={() => toggleArchive(ev)}
                            className="inline-flex items-center gap-1 rounded-lg border border-ink-900/15 px-2.5 py-1.5 text-xs font-bold hover:bg-cream-100"
                            title={ev.archived ? 'Unarchive' : 'Archive'}
                          >
                            <Archive className="h-3.5 w-3.5" />
                            {ev.archived ? 'Restore' : 'Archive'}
                          </button>
                        ) : null}
                        {isAdmin ? (
                          <button
                            type="button"
                            onClick={() => remove(ev)}
                            className="inline-flex items-center gap-1 rounded-lg border border-berry-500/30 px-2.5 py-1.5 text-xs font-bold text-berry-600 hover:bg-berry-500/10"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
