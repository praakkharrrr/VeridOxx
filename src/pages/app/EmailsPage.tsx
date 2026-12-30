import { useEffect, useState } from 'react';
import { AlertCircle, Mail, RefreshCw, Send } from 'lucide-react';
import { apiRequest } from '../../lib/api';

interface EmailStatus {
  provider: string;
  configured: boolean;
  note: string;
}

interface Delivery {
  id: string;
  recipient_email: string;
  subject: string;
  provider: string;
  status: string;
  attempts: number;
  last_error: string | null;
  created_at: string;
}

interface CertItem {
  id: string;
  certificate_code: string;
  student_name: string;
  recipient_email: string | null;
}

export function EmailsPage() {
  const [status, setStatus] = useState<EmailStatus | null>(null);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [certs, setCerts] = useState<CertItem[]>([]);
  const [selectedCert, setSelectedCert] = useState('');

  const load = async () => {
    const [st, hist, cs] = await Promise.all([
      apiRequest<EmailStatus>('/api/emails/status'),
      apiRequest<Delivery[]>('/api/emails/history'),
      apiRequest<{ items: CertItem[] }>('/api/certificates?page_size=100'),
    ]);
    setStatus(st);
    setDeliveries(hist);
    setCerts(cs.items);
    if (!selectedCert && cs.items[0]) setSelectedCert(cs.items[0].id);
  };

  useEffect(() => {
    load().catch(() => null);
  }, []);

  const sendOne = async () => {
    if (!selectedCert) return;
    await apiRequest('/api/emails/send', {
      method: 'POST',
      body: JSON.stringify({ certificate_ids: [selectedCert] }),
    });
    await load();
  };

  const retry = async (id: string) => {
    await apiRequest(`/api/emails/${id}/retry`, { method: 'POST' });
    await load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-gold-700">Resend / Amazon SES</p>
        <h1 className="mt-1 font-display text-4xl text-ink-900">Email Delivery</h1>
      </div>

      {status && !status.configured ? (
        <div className="flex items-start gap-3 rounded-2xl border border-gold-500/40 bg-gold-100/60 p-4 text-sm text-ink-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" />
          <div>
            <p className="font-bold">Email provider pending credentials</p>
            <p className="mt-0.5 text-xs text-ink-900/70">{status.note} Owliflow never fakes successful delivery.</p>
          </div>
        </div>
      ) : null}

      <div className="rounded-[24px] border border-ink-900/10 bg-white p-6 shadow-card">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-ink-900">
          <Mail className="h-4 w-4 text-gold-600" /> Send Certificate Email
        </h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <select value={selectedCert} onChange={(e) => setSelectedCert(e.target.value)} className="field flex-1">
            {certs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.certificate_code} — {c.student_name} ({c.recipient_email || 'no email'})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={sendOne}
            disabled={!selectedCert}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-bold text-cream-50 disabled:opacity-50"
          >
            <Send className="h-4 w-4" /> Send Email
          </button>
        </div>
      </div>

      <div className="rounded-[24px] border border-ink-900/10 bg-white shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink-900/10 bg-cream-50 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink-900/50">
              <tr>
                <th className="px-5 py-3">Recipient</th>
                <th className="px-5 py-3">Subject</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Attempts</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-900/[0.06]">
              {deliveries.map((d) => (
                <tr key={d.id}>
                  <td className="px-5 py-3 font-mono text-xs">{d.recipient_email}</td>
                  <td className="px-5 py-3 text-xs">{d.subject}</td>
                  <td className="px-5 py-3">
                    <span className="rounded-full bg-cream-100 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                      {d.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs">{d.attempts}</td>
                  <td className="px-5 py-3 text-right">
                    <button type="button" onClick={() => retry(d.id)} className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold">
                      <RefreshCw className="h-3 w-3" /> Retry
                    </button>
                  </td>
                </tr>
              ))}
              {deliveries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-sm text-ink-900/50">No email deliveries recorded yet.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
