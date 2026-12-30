import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileBadge2,
  Loader2,
  Mail,
  QrCode,
  ShieldX,
  Users,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';

interface OverviewData {
  events: number;
  participants: number;
  certificates: number;
  certificates_valid: number;
  certificates_revoked: number;
  jobs_pending: number;
  jobs_failed: number;
  emails_sent: number;
  emails_pending: number;
  emails_failed: number;
  verifications: number;
  by_event: { event_id: string; event_name: string; participants: number; certificates: number }[];
}

export function Overview() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<OverviewData>('/api/analytics/overview')
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-gold-600" />
      </div>
    );
  }

  const cards = [
    { label: 'Events', value: data?.events ?? 0, icon: CalendarDays, color: 'text-ink-900' },
    { label: 'Participants', value: data?.participants ?? 0, icon: Users, color: 'text-ink-900' },
    { label: 'Certificates Issued', value: data?.certificates ?? 0, icon: FileBadge2, color: 'text-verify-600' },
    { label: 'Valid Certificates', value: data?.certificates_valid ?? 0, icon: CheckCircle2, color: 'text-verify-600' },
    { label: 'Revoked', value: data?.certificates_revoked ?? 0, icon: ShieldX, color: 'text-berry-600' },
    { label: 'Pending Jobs', value: data?.jobs_pending ?? 0, icon: Clock, color: 'text-gold-700' },
    { label: 'Failed Jobs', value: data?.jobs_failed ?? 0, icon: AlertTriangle, color: 'text-berry-600' },
    { label: 'Verifications', value: data?.verifications ?? 0, icon: QrCode, color: 'text-ink-900' },
    { label: 'Emails Sent', value: data?.emails_sent ?? 0, icon: Mail, color: 'text-verify-600' },
    { label: 'Emails Pending Config', value: data?.emails_pending ?? 0, icon: Mail, color: 'text-gold-700' },
  ];

  const maxBar = Math.max(1, ...(data?.by_event.map((e) => Math.max(e.participants, e.certificates)) || [1]));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-gold-700">Live Database Analytics</p>
          <h1 className="mt-1 font-display text-4xl text-ink-900">Workspace Overview</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/app/events"
            className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-4 py-2 text-xs font-bold text-cream-50 hover:bg-ink-800"
          >
            New Event <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/app/studio"
            className="inline-flex items-center gap-1.5 rounded-full border border-ink-900/15 bg-white px-4 py-2 text-xs font-bold text-ink-900 hover:border-ink-900/40"
          >
            Open Studio
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-ink-900/10 bg-white p-4 shadow-card">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-900/45">{c.label}</span>
              <c.icon className={`h-4 w-4 ${c.color}`} />
            </div>
            <p className={`mt-2.5 text-3xl font-extrabold tracking-tight ${c.color}`}>
              {c.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-[24px] border border-ink-900/10 bg-white p-6 shadow-card">
        <h2 className="text-lg font-extrabold text-ink-900">Event Activity Breakdown</h2>
        <p className="mt-0.5 text-xs text-ink-900/50">Participants imported vs certificates issued per event.</p>
        {data && data.by_event.length > 0 ? (
          <div className="mt-5 space-y-4">
            {data.by_event.map((ev) => (
              <div key={ev.event_id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-ink-900">
                  <span className="truncate">{ev.event_name}</span>
                  <span className="font-mono text-ink-900/55">
                    {ev.participants} participants · {ev.certificates} certs
                  </span>
                </div>
                <div className="flex h-3 w-full gap-1 overflow-hidden rounded-full bg-cream-100">
                  <div
                    className="h-full rounded-full bg-ink-900/80 transition-all"
                    style={{ width: `${(ev.participants / maxBar) * 100}%` }}
                  />
                </div>
                <div className="flex h-2 w-full gap-1 overflow-hidden rounded-full bg-cream-100">
                  <div
                    className="h-full rounded-full bg-gold-400 transition-all"
                    style={{ width: `${(ev.certificates / maxBar) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-ink-900/15 bg-cream-50 p-8 text-center text-sm text-ink-900/55">
            No events yet. Create your first event to start importing participants and issuing certificates.
          </div>
        )}
      </div>
    </div>
  );
}
