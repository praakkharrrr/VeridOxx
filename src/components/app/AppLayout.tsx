import { Navigate, NavLink, Outlet, Link } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  CreditCard,
  FileBadge2,
  FolderArchive,
  Layers,
  Loader2,
  LogOut,
  Mail,
  Moon,
  ScrollText,
  Settings,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { useTheme } from '../../lib/theme';
import { OwlMark } from '../Logo';

const LINKS = [
  { to: '/app', label: 'Overview', icon: BarChart3, end: true },
  { to: '/app/events', label: 'Events', icon: CalendarDays },
  { to: '/app/participants', label: 'Participants & Imports', icon: Users },
  { to: '/app/studio', label: 'Certificate Studio', icon: Layers },
  { to: '/app/generation', label: 'Generation Jobs', icon: FileBadge2 },
  { to: '/app/library', label: 'Certificate Library', icon: FolderArchive },
  { to: '/app/emails', label: 'Email Delivery', icon: Mail },
  { to: '/app/audit', label: 'Audit Logs', icon: ScrollText },
  { to: '/app/billing', label: 'Pricing & Credits', icon: CreditCard },
  { to: '/app/settings', label: 'Org & Team', icon: Settings },
];

export function AppLayout() {
  const { user, org, organizations, loading, logout, switchOrganization } = useAuth();
  const { theme, toggleTheme } = useTheme();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-50">
        <Loader2 className="h-7 w-7 animate-spin text-gold-600" />
      </div>
    );
  }

  if (!user || !org) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex min-h-screen bg-cream-50 text-ink-900">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/10 bg-ink-950 text-cream-50 lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <OwlMark className="h-8 w-8" />
            <span className="text-lg font-extrabold tracking-tight">
              Owliflow<span className="text-gold-400">.</span>
            </span>
          </Link>
        </div>

        {/* Org switcher */}
        <div className="border-b border-white/10 p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream-100/45">Organization</p>
          <select
            value={org.id}
            onChange={(e) => switchOrganization(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-sm font-semibold text-cream-50 focus:border-gold-400 focus:outline-none"
          >
            {organizations.map((o) => (
              <option key={o.id} value={o.id} className="bg-ink-900 text-cream-50">
                {o.name} ({o.role})
              </option>
            ))}
          </select>
          <div className="mt-2 flex items-center justify-between text-[11px] text-cream-100/50">
            <span className="inline-flex items-center gap-1 capitalize">
              <ShieldCheck className="h-3.5 w-3.5 text-gold-400" /> {org.role}
            </span>
            <Link to="/verify" target="_blank" className="text-gold-300 hover:underline">
              Public Verify ↗
            </Link>
          </div>
          <Link
            to="/app/billing"
            className="mt-3 flex items-center justify-between rounded-xl border border-gold-400/25 bg-gold-400/10 px-3 py-2 text-[11px] font-bold text-gold-200 transition hover:bg-gold-400/20"
          >
            <span className="capitalize">{org.plan_tier} Plan</span>
            <span className="font-mono">{(org.credits_balance ?? 0).toLocaleString('en-IN')} credits</span>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-gold-400 text-ink-950 font-bold'
                    : 'text-cream-100/70 hover:bg-white/[0.07] hover:text-cream-50'
                }`
              }
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 truncate text-xs text-cream-100/60">
            <p className="font-bold text-cream-50">{user.full_name}</p>
            <p className="truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="mb-2 flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-bold text-cream-100/80 transition hover:bg-white/10 hover:text-cream-50"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-gold-300" /> : <Moon className="h-3.5 w-3.5" />}
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-bold text-cream-100/80 transition hover:bg-white/10 hover:text-cream-50"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="flex h-14 items-center justify-between border-b border-ink-900/10 bg-ink-950 px-4 text-cream-50 lg:hidden">
          <Link to="/app" className="flex items-center gap-2 font-extrabold">
            <OwlMark className="h-7 w-7" /> Owliflow
          </Link>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold capitalize">
              {org.role}
            </span>
            <button onClick={logout} className="rounded-lg border border-white/20 px-2.5 py-1 text-xs">
              Out
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden p-5 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
