import { useEffect, useState } from 'react';
import { Loader2, ScrollText } from 'lucide-react';
import { apiRequest } from '../../lib/api';

interface AuditItem {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  actor_email: string | null;
  details: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

export function AuditPage() {
  const [logs, setLogs] = useState<AuditItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<AuditItem[]>('/api/analytics/audit-logs')
      .then(setLogs)
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-gold-700">Security &amp; Compliance</p>
        <h1 className="mt-1 font-display text-4xl text-ink-900">Audit Logs</h1>
      </div>

      <div className="rounded-[24px] border border-ink-900/10 bg-white shadow-card overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-12"><Loader2 className="h-6 w-6 animate-spin text-gold-600" /></div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-sm text-ink-900/50">
            <ScrollText className="mx-auto mb-2 h-8 w-8 text-ink-900/30" />
            No audit events recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink-900/10 bg-cream-50 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink-900/50">
                <tr>
                  <th className="px-5 py-3">Timestamp</th>
                  <th className="px-5 py-3">Action</th>
                  <th className="px-5 py-3">Actor</th>
                  <th className="px-5 py-3">Entity</th>
                  <th className="px-5 py-3">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-900/[0.06] text-xs">
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-5 py-3 font-mono text-ink-900/60">
                      {new Date(l.created_at).toLocaleString()}
                    </td>
                    <td className="px-5 py-3 font-mono font-bold text-ink-900">{l.action}</td>
                    <td className="px-5 py-3">{l.actor_email || 'system'}</td>
                    <td className="px-5 py-3 font-mono text-ink-900/65">{l.entity_type}</td>
                    <td className="px-5 py-3 font-mono text-ink-900/50">{l.ip_address || '—'}</td>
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
