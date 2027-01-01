import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider } from './lib/auth';
import { ThemeProvider } from './lib/theme';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AppLayout } from './components/app/AppLayout';
import { Home } from './pages/Home';

const Verify = lazy(() => import('./pages/Verify').then((m) => ({ default: m.Verify })));
const About = lazy(() => import('./pages/About').then((m) => ({ default: m.About })));
const Contact = lazy(() => import('./pages/Contact').then((m) => ({ default: m.Contact })));
const Legal = lazy(() => import('./pages/Legal').then((m) => ({ default: m.Legal })));
const Pricing = lazy(() => import('./pages/Pricing').then((m) => ({ default: m.Pricing })));
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));
const Signup = lazy(() => import('./pages/Signup').then((m) => ({ default: m.Signup })));
const NotFound = lazy(() => import('./pages/NotFound').then((m) => ({ default: m.NotFound })));

const Overview = lazy(() => import('./pages/app/Overview').then((m) => ({ default: m.Overview })));
const EventsPage = lazy(() => import('./pages/app/EventsPage').then((m) => ({ default: m.EventsPage })));
const ParticipantsPage = lazy(() => import('./pages/app/ParticipantsPage').then((m) => ({ default: m.ParticipantsPage })));
const StudioPage = lazy(() => import('./pages/app/StudioPage').then((m) => ({ default: m.StudioPage })));
const GenerationPage = lazy(() => import('./pages/app/GenerationPage').then((m) => ({ default: m.GenerationPage })));
const LibraryPage = lazy(() => import('./pages/app/LibraryPage').then((m) => ({ default: m.LibraryPage })));
const EmailsPage = lazy(() => import('./pages/app/EmailsPage').then((m) => ({ default: m.EmailsPage })));
const AuditPage = lazy(() => import('./pages/app/AuditPage').then((m) => ({ default: m.AuditPage })));
const SettingsPage = lazy(() => import('./pages/app/SettingsPage').then((m) => ({ default: m.SettingsPage })));

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      const t = window.setTimeout(() => {
        const el = document.getElementById(id);
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY - 68;
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }
      }, 90);
      return () => window.clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

function RouteFallback() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-ink-900">
      <Loader2 className="h-7 w-7 animate-spin text-gold-400" aria-label="Loading page" />
    </div>
  );
}

function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-cream-50">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ScrollManager />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            {/* Public Marketing & Verification */}
            <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
            <Route path="/verify" element={<PublicLayout><Verify /></PublicLayout>} />
            <Route path="/about" element={<PublicLayout><About /></PublicLayout>} />
            <Route path="/contact" element={<PublicLayout><Contact /></PublicLayout>} />
            <Route path="/pricing" element={<PublicLayout><Pricing /></PublicLayout>} />
            <Route path="/legal" element={<PublicLayout><Legal /></PublicLayout>} />
            <Route path="/login" element={<PublicLayout><Login /></PublicLayout>} />
            <Route path="/signup" element={<PublicLayout><Signup /></PublicLayout>} />
            <Route path="/register" element={<Navigate to="/signup" replace />} />
            <Route path="/studio" element={<Navigate to="/app/studio" replace />} />

            {/* Protected SaaS Workspace */}
            <Route path="/app" element={<AppLayout />}>
              <Route index element={<Overview />} />
              <Route path="events" element={<EventsPage />} />
              <Route path="participants" element={<ParticipantsPage />} />
              <Route path="studio" element={<StudioPage />} />
              <Route path="generation" element={<GenerationPage />} />
              <Route path="library" element={<LibraryPage />} />
              <Route path="emails" element={<EmailsPage />} />
              <Route path="audit" element={<AuditPage />} />
              <Route path="billing" element={<Pricing embedded />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<PublicLayout><NotFound /></PublicLayout>} />
          </Routes>
        </Suspense>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
