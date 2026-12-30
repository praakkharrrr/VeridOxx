import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FolderArchive, Loader2, RefreshCw, ShieldX } from 'lucide-react';
import { apiRequest, ApiError, downloadFile } from '../../lib/api';

interface CertItem {
  id: string;
  certificate_code: string;
  event_id: string;
  event_name: string;
  student_name: string;
  recipient_email: string | null;
  status: string;
  issue_date: string;
}

interface ExportItem {
  id: string;
  export_type: string;
  status: string;
  certificate_count: number;
  download_url: string | null;
  error_message?: string | null;
}

export function LibraryPage() {
  const [certs, setCerts] = useState<CertItem[]>([]);
  const [exportsList, setExportsList] = useState<ExportItem[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [exportingType, setExportingType] = useState<'zip' | 'combined_pdf' | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, eRes] = await Promise.all([
        apiRequest<{ items: CertItem[] }>(
          `/api/certificates?search=${encodeURIComponent(search)}&status=${encodeURIComponent(statusFilter)}`,
        ),
        apiRequest<ExportItem[]>('/api/certificates/exports/list'),
      ]);
      setCerts(cRes.items);
      setExportsList(eRes);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to load certificates.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    load();
    return () => {
      if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
    };
  }, [load]);

  const startExport = async (type: 'zip' | 'combined_pdf') => {
    if (exportingType) return;
    setError(null);
    setExportingType(type);
    const label = type === 'zip' ? 'ZIP archive' : 'Combined PDF';
    setExportNotice(`Preparing ${label}...`);
    try {
      const created = await apiRequest<{ id: string }>('/api/certificates/exports', {
        method: 'POST',
        body: JSON.stringify({ export_type: type }),
      });

      if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);

      const checkExport = async (): Promise<boolean> => {
        const list = await apiRequest<ExportItem[]>('/api/certificates/exports/list');
        setExportsList(list);
        const match = list.find((item) => item.id === created.id);
        if (!match) return false;
        if (match.status === 'completed' && match.download_url) {
          setExportNotice(`${label} ready (${match.certificate_count} certs). Downloading...`);
          setExportingType(null);
          const link = document.createElement('a');
          link.href = match.download_url;
          link.download = `owliflow-export-${match.id.slice(0, 8)}.${type === 'zip' ? 'zip' : 'pdf'}`;
          document.body.appendChild(link);
          link.click();
          link.remove();
          return true;
        }
        if (match.status === 'failed') {
          setError(match.error_message || `${label} export failed.`);
          setExportNotice(null);
          setExportingType(null);
          return true;
        }
        return false;
      };

      const doneImmediately = await checkExport();
      if (!doneImmediately) {
        pollTimerRef.current = window.setInterval(async () => {
          try {
            const done = await checkExport();
            if (done && pollTimerRef.current) {
              window.clearInterval(pollTimerRef.current);
              pollTimerRef.current = null;
            }
          } catch {
            // Keep polling on transient errors
          }
        }, 1000);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : `Failed to start ${label} export.`);
      setExportNotice(null);
      setExportingType(null);
    }
  };

  const revoke = async (cert: CertItem) => {
    const reason = window.prompt(`Reason to revoke ${cert.certificate_code}?`, 'Issued in error');
    if (reason === null) return;
    await apiRequest(`/api/certificates/${cert.id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: 'revoked', reason }),
    });
    await load();
  };

  const reissue = async (cert: CertItem) => {
    const newName = window.prompt(`Updated recipient name for reissue:`, cert.student_name);
    if (!newName) return;
    await apiRequest(`/api/certificates/${cert.id}/reissue`, {
      method: 'POST',
      body: JSON.stringify({ student_name: newName }),
    });
    await load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-gold-700">Issued Credentials</p>
          <h1 className="mt-1 font-display text-4xl text-ink-900">Certificate Library</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={exportingType !== null}
            onClick={() => startExport('zip')}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-4 py-2 text-xs font-bold text-cream-50 disabled:opacity-60"
          >
            {exportingType === 'zip' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FolderArchive className="h-3.5 w-3.5" />}
            {exportingType === 'zip' ? 'Exporting ZIP...' : 'Export ZIP'}
          </button>
          <button
            type="button"
            disabled={exportingType !== null}
            onClick={() => startExport('combined_pdf')}
            className="inline-flex items-center gap-1.5 rounded-full border border-ink-900/15 bg-white px-4 py-2 text-xs font-bold disabled:opacity-60"
          >
            {exportingType === 'combined_pdf' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            {exportingType === 'combined_pdf' ? 'Building PDF...' : 'Combined PDF'}
          </button>
        </div>
      </div>

      {exportNotice ? (
        <div className="rounded-xl border border-gold-500/30 bg-gold-500/10 px-4 py-3 text-sm font-medium text-ink-900">{exportNotice}</div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-berry-500/30 bg-berry-500/10 px-4 py-3 text-sm font-medium text-berry-600">{error}</div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search participant or certificate ID..."
          className="field sm:w-80"
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="field sm:w-44">
          <option value="">All statuses</option>
          <option value="valid">Valid</option>
          <option value="revoked">Revoked</option>
          <option value="suspended">Suspended</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      <div className="rounded-[24px] border border-ink-900/10 bg-white shadow-card overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-12"><Loader2 className="h-6 w-6 animate-spin text-gold-600" /></div>
        ) : certs.length === 0 ? (
          <div className="p-12 text-center text-sm text-ink-900/50">No certificates match your filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink-900/10 bg-cream-50 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink-900/50">
                <tr>
                  <th className="px-5 py-3">Certificate ID</th>
                  <th className="px-5 py-3">Participant</th>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-900/[0.06]">
                {certs.map((c) => (
                  <tr key={c.id} className="hover:bg-cream-50/50">
                    <td className="px-5 py-3 font-mono text-xs font-bold">{c.certificate_code}</td>
                    <td className="px-5 py-3 font-bold">{c.student_name}</td>
                    <td className="px-5 py-3 text-xs text-ink-900/70">{c.event_name}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          c.status === 'valid'
                            ? 'bg-verify-100 text-verify-700'
                            : 'bg-berry-500/15 text-berry-600'
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => downloadFile(`/api/certificates/${c.id}/download`, `${c.certificate_code}.pdf`)}
                          className="rounded-lg border px-2 py-1 text-xs font-bold hover:bg-cream-100"
                          title="Download PDF"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => reissue(c)}
                          className="rounded-lg border px-2 py-1 text-xs font-bold hover:bg-cream-100"
                          title="Reissue"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                        </button>
                        {c.status === 'valid' ? (
                          <button
                            type="button"
                            onClick={() => revoke(c)}
                            className="rounded-lg border border-berry-500/30 px-2 py-1 text-xs font-bold text-berry-600 hover:bg-berry-500/10"
                            title="Revoke"
                          >
                            <ShieldX className="h-3.5 w-3.5" />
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

      {exportsList.length > 0 ? (
        <div className="rounded-[24px] border border-ink-900/10 bg-white p-5 shadow-card">
          <h3 className="text-sm font-extrabold text-ink-900">Recent Bulk Exports (Signed Links)</h3>
          <div className="mt-3 space-y-2">
            {exportsList.map((ex) => (
              <div key={ex.id} className="flex flex-col gap-1.5 rounded-xl bg-cream-50 px-4 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                <span className="font-mono font-bold uppercase break-words">{ex.export_type} · {ex.certificate_count} certs · {ex.status}</span>
                {ex.download_url ? (
                  <a href={ex.download_url} className="font-bold text-gold-700 hover:underline">
                    Download ↗
                  </a>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
