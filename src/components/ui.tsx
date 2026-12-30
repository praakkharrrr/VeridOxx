import { type ButtonHTMLAttributes, type ReactNode, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Star } from 'lucide-react';

/* ------------------------------ layout ------------------------------ */

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1220px] px-5 sm:px-8 lg:px-10 ${className}`}>{children}</div>;
}

/* ------------------------------ typography ------------------------------ */

/** tone="light" = for light backgrounds, tone="dark" = for dark backgrounds */
export function Eyebrow({
  children,
  tone = 'light',
  className = '',
}: {
  children: ReactNode;
  tone?: 'light' | 'dark';
  className?: string;
}) {
  return (
    <p
      className={`flex items-center gap-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.22em] ${
        tone === 'light' ? 'text-ink-900/55' : 'text-gold-300'
      } ${className}`}
    >
      <span
        className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${tone === 'light' ? 'bg-gold-500' : 'bg-gold-400'}`}
      />
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  tone = 'light',
  align = 'left',
  className = '',
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  tone?: 'light' | 'dark';
  align?: 'left' | 'center';
  className?: string;
}) {
  const onLight = tone === 'light';
  return (
    <div className={`${align === 'center' ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl'} ${className}`}>
      {eyebrow ? (
        <Eyebrow tone={tone} className={align === 'center' ? 'justify-center' : ''}>
          {eyebrow}
        </Eyebrow>
      ) : null}
      <h2
        className={`mt-4 font-display text-[2.35rem] leading-[1.04] tracking-[-0.01em] sm:text-5xl lg:text-[3.5rem] ${
          onLight ? 'text-ink-900' : 'text-cream-50'
        }`}
      >
        {title}
      </h2>
      {subtitle ? (
        <p
          className={`mt-5 text-base leading-relaxed sm:text-lg ${
            onLight ? 'text-ink-900/60' : 'text-cream-100/65'
          }`}
        >
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------ motion ------------------------------ */

export function Reveal({
  children,
  delay = 0,
  y = 26,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Counter({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  duration = 1800,
  className = '',
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(value * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, duration, reduce]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}

/* ------------------------------ buttons ------------------------------ */

export type BtnVariant = 'primary' | 'dark' | 'outline-light' | 'outline-dark' | 'ghost-light' | 'ghost-dark';
export type BtnSize = 'sm' | 'md' | 'lg';

const BTN_BASE =
  'group relative inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';

const BTN_SIZES: Record<BtnSize, string> = {
  sm: 'h-10 px-4 text-sm',
  md: 'h-12 px-6 text-[15px]',
  lg: 'h-[54px] px-7 text-base',
};

const BTN_VARIANTS: Record<BtnVariant, string> = {
  primary:
    'bg-gold-400 text-ink-950 shadow-[0_10px_30px_-10px_rgba(242,174,46,0.6)] hover:-translate-y-0.5 hover:bg-gold-300 hover:shadow-[0_16px_40px_-12px_rgba(242,174,46,0.75)] focus-visible:ring-offset-cream-50',
  dark: 'bg-ink-900 text-cream-50 shadow-[0_14px_34px_-14px_rgba(7,12,26,0.65)] hover:-translate-y-0.5 hover:bg-ink-800 focus-visible:ring-offset-cream-50',
  'outline-light':
    'border border-ink-900/15 bg-white/70 text-ink-900 hover:-translate-y-0.5 hover:border-ink-900/35 hover:bg-white focus-visible:ring-offset-cream-50',
  'outline-dark':
    'border border-white/20 bg-white/[0.04] text-cream-50 hover:-translate-y-0.5 hover:border-gold-400/60 hover:bg-white/10 focus-visible:ring-offset-ink-900',
  'ghost-light': 'text-ink-900 hover:bg-ink-900/[0.06] focus-visible:ring-offset-cream-50',
  'ghost-dark': 'text-cream-50 hover:bg-white/10 focus-visible:ring-offset-ink-900',
};

function btnClass(variant: BtnVariant, size: BtnSize, className: string): string {
  return `${BTN_BASE} ${BTN_SIZES[size]} ${BTN_VARIANTS[variant]} ${className}`;
}

function BtnInner({ children, withArrow }: { children: ReactNode; withArrow?: boolean }) {
  return (
    <>
      {children}
      {withArrow ? (
        <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
      ) : null}
    </>
  );
}

export function ButtonLink({
  to,
  href,
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  withArrow = false,
  target,
  rel,
}: {
  to?: string;
  href?: string;
  variant?: BtnVariant;
  size?: BtnSize;
  className?: string;
  children: ReactNode;
  withArrow?: boolean;
  target?: string;
  rel?: string;
}) {
  const cls = btnClass(variant, size, className);
  if (to) {
    return (
      <Link to={to} className={cls} target={target} rel={rel}>
        <BtnInner withArrow={withArrow}>{children}</BtnInner>
      </Link>
    );
  }
  return (
    <a href={href} className={cls} target={target} rel={rel}>
      <BtnInner withArrow={withArrow}>{children}</BtnInner>
    </a>
  );
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  withArrow = false,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: BtnVariant;
  size?: BtnSize;
  withArrow?: boolean;
}) {
  return (
    <button type="button" {...rest} className={btnClass(variant, size, className)}>
      <BtnInner withArrow={withArrow}>{children}</BtnInner>
    </button>
  );
}

/* ------------------------------ misc ------------------------------ */

/** tone="onLight" = light background, tone="onDark" = dark background */
export function CheckLine({
  children,
  tone = 'onLight',
}: {
  children: ReactNode;
  tone?: 'onLight' | 'onDark';
}) {
  return (
    <li className="flex items-start gap-3">
      <span
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
          tone === 'onLight' ? 'bg-ink-900 text-gold-300' : 'bg-gold-400 text-ink-950'
        }`}
      >
        <Check className="h-3 w-3" strokeWidth={3} />
      </span>
      <span className={`text-[15px] leading-relaxed ${tone === 'onLight' ? 'text-ink-900/75' : 'text-cream-100/80'}`}>
        {children}
      </span>
    </li>
  );
}

export function Stars({ className = '' }: { className?: string }) {
  return (
    <div className={`flex gap-0.5 ${className}`} aria-label="5 out of 5 stars">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className="h-4 w-4 fill-gold-400 text-gold-400" />
      ))}
    </div>
  );
}

export function Pill({
  children,
  className = '',
  tone = 'light',
}: {
  children: ReactNode;
  className?: string;
  tone?: 'light' | 'dark';
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.16em] ${
        tone === 'light'
          ? 'border border-ink-900/10 bg-white/70 text-ink-900/70'
          : 'border border-white/12 bg-white/[0.05] text-cream-100/80'
      } ${className}`}
    >
      {children}
    </span>
  );
}
