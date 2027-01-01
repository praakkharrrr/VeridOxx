import { useEffect, useState } from 'react';
import { Navigate, NavLink, Outlet, Link, useLocation } from 'react-router-dom';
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
  Menu,
  Moon,
  ScrollText,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { useBodyLock } from '../../lib/hooks';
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useBodyLock(mobileMenuOpen);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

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

  const sidebarContent = (onNavigate?: () => void) => (
    <>
      {/* Org switcher */}
      <div className="border-b border-white/10 p-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream-100/45">Organization</p>
        <select
          value={org.id}
          onChange={(e) => {
            switchOrganization(e.target.value);
            onNavigate?.();
          }}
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
          onClick={onNavigate}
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
            onClick={onNavigate}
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
        <a
          href="https://www.eleccio.in/"
          target="_blank"
          rel="noreferrer"
          className="mt-3 flex items-center justify-center gap-1.5 text-[10px] font-medium text-cream-100/45 transition hover:text-cream-100/80"
        >
          <span>by</span>
          <span className="inline-flex items-center rounded bg-white px-1.5 py-0.5">
            <img src="/eleccio-logo.jpg" alt="Eleccio" className="h-3 w-auto object-contain" />
          </span>
        </a>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-cream-50 text-ink-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/10 bg-ink-950 text-cream-50 lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <OwlMark className="h-8 w-8" />
            <span className="leading-tight">
              <span className="block text-lg font-extrabold tracking-tight">
                VeridOxx<span className="text-gold-400">.</span>
              </span>
              <span className="block font-mono text-[9.5px] uppercase tracking-[0.16em] text-cream-100/50">
                by Eleccio
              </span>
            </span>
          </Link>
        </div>
        {sidebarContent()}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-ink-950/70 backdrop-blur-sm"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-white/10 bg-ink-950 text-cream-50 shadow-2xl">
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-4">
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2">
                <OwlMark className="h-7 w-7" />
                <span className="text-base font-extrabold tracking-tight">
                  VeridOxx<span className="text-gold-400">.</span>
                </span>
              </Link>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-cream-100/75 hover:bg-white/10 hover:text-cream-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {sidebarContent(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/10 bg-ink-950 px-3 text-cream-50 lg:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-cream-50 hover:bg-white/10"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/app" className="flex items-center gap-2 font-extrabold">
              <OwlMark className="h-6 w-6" /> VeridOxx
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold capitalize">
              {org.role}
            </span>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg border border-white/20 px-2.5 py-1 text-xs font-semibold hover:bg-white/10"
            >
              Out
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
