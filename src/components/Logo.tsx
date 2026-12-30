import { Link } from 'react-router-dom';

/** The Owliflow owl — two amber eyes and ear tufts on an ink badge. */
export function OwlMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="owl-bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#152042" />
          <stop offset="1" stopColor="#070C1A" />
        </linearGradient>
        <linearGradient id="owl-gold" x1="10" y1="8" x2="38" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFD37A" />
          <stop offset="1" stopColor="#F2AE2E" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill="url(#owl-bg)" />
      <rect
        x="0.75"
        y="0.75"
        width="46.5"
        height="46.5"
        rx="13.25"
        fill="none"
        stroke="url(#owl-gold)"
        strokeOpacity="0.55"
        strokeWidth="1.5"
      />
      {/* ear tufts */}
      <path d="M13.9 21.6 12.4 11.4l8.6 5.4Z" fill="url(#owl-gold)" />
      <path d="M34.1 21.6 35.6 11.4l-8.6 5.4Z" fill="url(#owl-gold)" />
      {/* head */}
      <circle cx="24" cy="27.6" r="11.6" fill="url(#owl-gold)" />
      {/* eyes */}
      <circle cx="19.6" cy="26.4" r="4.7" fill="#0A1024" />
      <circle cx="28.4" cy="26.4" r="4.7" fill="#0A1024" />
      <circle cx="19.6" cy="26.4" r="2.1" fill="#FFD37A" />
      <circle cx="28.4" cy="26.4" r="2.1" fill="#FFD37A" />
      {/* beak */}
      <path d="M24 30.2 26.3 33.2 24 36.4 21.7 33.2Z" fill="#0A1024" />
    </svg>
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
    <Link to="/" className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="Owliflow — home">
      <span className="transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-105">
        <OwlMark className={markClass} />
      </span>
      <span
        className={`text-[22px] font-extrabold leading-none tracking-[-0.035em] ${
          tone === 'dark' ? 'text-cream-50' : 'text-ink-900'
        }`}
      >
        Owliflow<span className="text-gold-400">.</span>
      </span>
    </Link>
  );
}
