import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Trash2, UserPlus } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import { useAuth } from '../../lib/auth';

interface Member {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: string;
}

export function SettingsPage() {
  const { org, refresh } = useAuth();
  const isAdmin = org?.role === 'owner' || org?.role === 'admin';

  const [name, setName] = useState(org?.name || '');
  const [supportEmail, setSupportEmail] = useState(org?.support_email || '');
  const [privacy, setPrivacy] = useState<Record<string, boolean>>(org?.public_privacy_settings || {});
  const [members, setMembers] = useState<Member[]>([]);
  const [mName, setMName] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mRole, setMRole] = useState('editor');
  const [mPass, setMPass] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadMembers = () => apiRequest<Member[]>('/api/orgs/members').then(setMembers).catch(() => null);

  useEffect(() => {
    loadMembers();
  }, []);

  const saveOrg = async (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    try {
      await apiRequest('/api/orgs/current', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          support_email: supportEmail,
          public_privacy_settings: privacy,
        }),
      });
      await refresh();
      setMsg('Organization settings saved.');
    } catch (error) {
      setErr(error instanceof ApiError ? error.detail : 'Failed to save settings.');
    }
  };

  const addMember = async (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    try {
      await apiRequest('/api/orgs/members', {
        method: 'POST',
        body: JSON.stringify({
          full_name: mName,
          email: mEmail,
          role: mRole,
          temporary_password: mPass || undefined,
        }),
      });
      setMName('');
      setMEmail('');
      setMPass('');
      await loadMembers();
      setMsg('Team member added.');
    } catch (error) {
      setErr(error instanceof ApiError ? error.detail : 'Could not add member.');
    }
  };

  const removeMember = async (id: string) => {
    await apiRequest(`/api/orgs/members/${id}`, { method: 'DELETE' });
    await loadMembers();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-gold-700">Organization &amp; RBAC</p>
        <h1 className="mt-1 font-display text-4xl text-ink-900">Settings &amp; Team</h1>
      </div>

      {err ? <div className="rounded-xl border border-berry-500/30 bg-berry-500/10 px-4 py-2.5 text-sm text-berry-600">{err}</div> : null}
      {msg ? <div className="rounded-xl border border-verify-500/30 bg-verify-100/60 px-4 py-2.5 text-sm text-verify-700">{msg}</div> : null}

      <form onSubmit={saveOrg} className="rounded-[24px] border border-ink-900/10 bg-white p-6 shadow-card space-y-4">
        <h2 className="text-base font-extrabold text-ink-900">Branding &amp; Public Verification Privacy</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label">Organization Name</label>
            <input disabled={!isAdmin} value={name} onChange={(e) => setName(e.target.value)} className="field" />
          </div>
          <div>
            <label className="field-label">Support Email</label>
            <input disabled={!isAdmin} value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} className="field" />
          </div>
        </div>

        <div className="grid gap-2 pt-2 sm:grid-cols-3 text-xs font-semibold">
          {[
            ['show_student_name', 'Show Student Name'],
            ['show_college_name', 'Show College Name'],
            ['show_achievement', 'Show Achievement'],
            ['show_course_name', 'Show Course Name'],
            ['show_completion_date', 'Show Completion Date'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 rounded-xl bg-cream-50 px-3 py-2">
              <input
                type="checkbox"
                disabled={!isAdmin}
                checked={privacy[key] ?? true}
                onChange={(e) => setPrivacy((p) => ({ ...p, [key]: e.target.checked }))}
              />
              {label}
            </label>
          ))}
        </div>

        {isAdmin ? (
          <button type="submit" className="rounded-full bg-ink-900 px-5 py-2 text-xs font-bold text-cream-50">
            Save Settings
          </button>
        ) : null}
      </form>

      <div className="rounded-[24px] border border-ink-900/10 bg-white p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-ink-900">Team Members &amp; Admin Access</h2>
          <span className="rounded-full bg-cream-100 px-3 py-1 font-mono text-[11px] font-bold text-ink-900/75">
            {members.length} / {org?.seat_limit && org.seat_limit >= 999 ? '∞' : (org?.seat_limit ?? 1)} seats
          </span>
        </div>

        {!org?.admin_access_unlocked ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold-500/35 bg-gold-100/50 p-4 text-xs text-ink-900">
            <div className="flex items-center gap-2.5">
              <Lock className="h-4 w-4 shrink-0 text-gold-700" />
              <span>
                <strong>Paid Admin Access Locked:</strong> Free accounts include 1 organizer seat and 5 certificate
                generations. Purchase any INR credit pack to unlock team Admin, Editor &amp; Viewer seats.
              </span>
            </div>
            <Link
              to="/app/billing"
              className="shrink-0 rounded-full bg-ink-900 px-4 py-1.5 font-bold text-cream-50 hover:bg-ink-800"
            >
              Upgrade Credits ↗
            </Link>
          </div>
        ) : null}

        {isAdmin && org?.admin_access_unlocked ? (
          <form onSubmit={addMember} className="grid gap-2.5 sm:grid-cols-4">
            <input required value={mName} onChange={(e) => setMName(e.target.value)} placeholder="Full name" className="field py-2 text-xs" />
            <input required type="email" value={mEmail} onChange={(e) => setMEmail(e.target.value)} placeholder="Email" className="field py-2 text-xs" />
            <select value={mRole} onChange={(e) => setMRole(e.target.value)} className="field py-2 text-xs">
              <option value="admin">Admin</option>
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
            <div className="flex gap-2">
              <input value={mPass} onChange={(e) => setMPass(e.target.value)} placeholder="Temp password" className="field py-2 text-xs" />
              <button type="submit" className="shrink-0 rounded-xl bg-gold-400 px-3 text-ink-950" title="Add member">
                <UserPlus className="h-4 w-4" />
              </button>
            </div>
          </form>
        ) : null}

        <div className="divide-y divide-ink-900/[0.06]">
          {members.map((m) => (
            <div key={m.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <p className="font-bold text-ink-900">{m.full_name}</p>
                <p className="text-xs text-ink-900/55">{m.email}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-cream-100 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                  {m.role}
                </span>
                {isAdmin && m.role !== 'owner' ? (
                  <button type="button" onClick={() => removeMember(m.id)} className="text-berry-600 hover:opacity-75">
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
