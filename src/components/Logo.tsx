import { Link } from 'react-router-dom';

/** The VeridOxx brand mark (transparent VX icon). */
export function OwlMark({
  className = 'h-9 w-9',
  tone = 'dark',
}: {
  className?: string;
  /** tone="dark" = for dark backgrounds (renders white mark) */
  tone?: 'dark' | 'light';
}) {
  return (
    <img
      src={tone === 'dark' ? '/veridoxx-icon-light.png' : '/veridoxx-icon-dark.png'}
      alt="VeridOxx"
      className={`object-contain ${className}`}
    />
  );
}

/** A pair of oversized owl eyes — used as decorative watermarks. */
export function OwlEyes({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 640 420" className={className} aria-hidden="true" fill="none">
      <g stroke="#F9C35B" strokeWidth="2.5">
        <circle cx="180" cy="210" r="150" />
        <circle cx="180" cy="210" r="88" />
        <circle cx="460" cy="210" r="150" />
        <circle cx="460" cy="210" r="88" />
      </g>
      <circle cx="180" cy="210" r="36" fill="#F9C35B" />
      <circle cx="460" cy="210" r="36" fill="#F9C35B" />
      <path d="M320 232 352 274 320 330 288 274Z" fill="#F9C35B" />
    </svg>
  );
}

export function Logo({
  tone = 'dark',
  className = '',
  markClass = 'h-9 w-9',
}: {
  /** tone="dark" = for dark backgrounds (light wordmark) */
  tone?: 'dark' | 'light';
  className?: string;
  markClass?: string;
}) {
  return (
    <Link to="/" className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="VeridOxx — home">
      <span className="transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-105">
        <OwlMark tone={tone} className={markClass} />
      </span>
      <span
        className={`text-[22px] font-extrabold leading-none tracking-[-0.035em] ${
          tone === 'dark' ? 'text-cream-50' : 'text-ink-900'
        }`}
      >
        VeridOxx<span className="text-gold-400">.</span>
      </span>
    </Link>
  );
}
