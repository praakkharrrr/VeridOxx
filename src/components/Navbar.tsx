import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react';
import { Logo } from './Logo';
import { ButtonLink, Container } from './ui';
import { useBodyLock } from '../lib/hooks';
import { useTheme } from '../lib/theme';

const NAV = [
  { label: 'Features', to: '/#features' },
  { label: 'How it works', to: '/#how-it-works' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
  { label: 'Verify', to: '/verify' },
];

const MOBILE_EXTRA = [
  { label: 'Certificate Studio', to: '/app/studio' },
  { label: 'Log in', to: '/login' },
  { label: 'Create account', to: '/signup' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  useBodyLock(open);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.hash]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        open
          ? 'border-b border-white/[0.08] bg-ink-950'
          : scrolled
            ? 'border-b border-white/[0.08] bg-ink-900/85 backdrop-blur-xl backdrop-saturate-150'
            : 'border-b border-transparent'
      }`}
    >
      <Container className="flex h-[68px] items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {NAV.map((item) =>
            item.to.includes('#') ? (
              <Link
                key={item.label}
                to={item.to}
                className="rounded-full px-4 py-2 text-[14.5px] font-medium text-cream-100/75 transition hover:bg-white/[0.07] hover:text-cream-50"
              >
                {item.label}
              </Link>
            ) : (
              <NavLink
                key={item.label}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-full px-4 py-2 text-[14.5px] font-medium transition ${
                    isActive
                      ? 'bg-white/[0.08] text-gold-300'
                      : 'text-cream-100/75 hover:bg-white/[0.07] hover:text-cream-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ),
          )}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-cream-50 transition hover:border-gold-400/60 hover:bg-white/[0.06]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-gold-300" /> : <Moon className="h-4 w-4" />}
          </button>
          <Link
            to="/login"
            className="inline-flex h-10 items-center rounded-full border border-white/15 px-4 text-sm font-semibold text-cream-50 transition hover:border-gold-400/60 hover:bg-white/[0.06]"
          >
            Log in
          </Link>
          <ButtonLink to="/signup" size="sm" className="h-10 px-5">
            Get started
          </ButtonLink>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-cream-50 transition hover:bg-white/10"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-gold-300" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-cream-50 transition hover:bg-white/10"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </Container>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-white/[0.08] lg:hidden"
          >
            <div className="max-h-[calc(100dvh-68px)] overflow-y-auto">
              <Container className="flex flex-col gap-1 py-5">
                {[...NAV, ...MOBILE_EXTRA].map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between rounded-xl px-3 py-3 text-base font-medium text-cream-100/85 transition hover:bg-white/[0.06] hover:text-cream-50"
                  >
                    {item.label}
                    <ArrowUpRight className="h-4 w-4 text-gold-300/70" />
                  </Link>
                ))}
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <ButtonLink to="/login" variant="outline-dark" size="md">
                    Log in
                  </ButtonLink>
                  <ButtonLink to="/signup" size="md">
                    Get started
                  </ButtonLink>
                </div>
              </Container>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
