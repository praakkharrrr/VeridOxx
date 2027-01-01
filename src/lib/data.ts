import type { ThemeId } from './certificate';

/* ------------------------------- stats ------------------------------- */

export interface Stat {
  value: number;
  decimals: number;
  prefix?: string;
  suffix: string;
  label: string;
  sub: string;
}

export const STATS: Stat[] = [
  { value: 10, decimals: 0, suffix: 'K+', label: 'Batch capacity', sub: 'Background worker queues' },
  { value: 9, decimals: 0, suffix: '', label: 'Dynamic fields', sub: 'Auto-mapped from CSV / XLSX' },
  { value: 4, decimals: 0, suffix: '', label: 'RBAC roles', sub: 'Owner, Admin, Editor, Viewer' },
  { value: 5, decimals: 0, suffix: '', label: 'Verification states', sub: 'Valid, Revoked, Expired, Suspended, Not Found' },
];

/* ---------------------------- institutions ---------------------------- */

export type InstitutionIcon = 'code' | 'shield' | 'terminal' | 'graduation' | 'cpu' | 'trophy';

export const INSTITUTIONS: { name: string; short: string; icon: InstitutionIcon }[] = [
  { name: 'Colleges & Universities', short: 'Universities', icon: 'graduation' },
  { name: 'Hackathons', short: 'Hackathons', icon: 'code' },
  { name: 'Training Providers', short: 'Training', icon: 'terminal' },
  { name: 'Security Programs', short: 'Compliance', icon: 'shield' },
  { name: 'Tech Conferences', short: 'Conferences', icon: 'cpu' },
  { name: 'Competitions & Fests', short: 'Competitions', icon: 'trophy' },
];

/* ------------------------------ features ------------------------------ */

export interface FeatureBlock {
  id: string;
  eyebrow: string;
  title: string;
  titleAccent: string;
  body: string;
  bullets: string[];
  linkLabel: string;
  linkTo: string;
}

export const FEATURES: FeatureBlock[] = [
  {
    id: 'generate',
    eyebrow: 'Event & Batch Processing',
    title: 'Generate certificates',
    titleAccent: 'at scale',
    body: 'Import CSV or XLSX sheets with 10,000+ participants, validate every row with configurable duplicate rules, and run generation in background workers.',
    bullets: [
      'CSV & XLSX import with auto-mapping',
      'Row validation & downloadable error reports',
      'Background generation queue with retries',
      'Unique certificate IDs & versioned templates',
    ],
    linkLabel: 'Open Certificate Studio',
    linkTo: '/app/studio',
  },
  {
    id: 'verify',
    eyebrow: 'Online Verification',
    title: 'Verify anywhere,',
    titleAccent: 'instantly',
    body: 'Every certificate carries a unique ID and QR code linking to the public verification portal — backed by the live database with hashed tokens and revocation support.',
    bullets: [
      'QR scan or manual ID lookup',
      'Privacy-aware public details',
      'Valid, Revoked, Expired, Suspended & Not Found',
      'Verification history & audit trail',
    ],
    linkLabel: 'Verify a certificate',
    linkTo: '/verify',
  },
  {
    id: 'design',
    eyebrow: 'Certificate Studio',
    title: 'Professional certificates your participants will',
    titleAccent: 'share',
    body: 'Upload your existing PDF/PNG/JPG background or design from scratch using VeridOxx’s drag-and-drop visual editor with dynamic placeholders and version history.',
    bullets: [
      'Upload templates or drag-and-drop design',
      '9 dynamic fields + QR code placement',
      'Undo/redo, layers, zoom & live preview',
      'Immutable published template versions',
    ],
    linkLabel: 'Launch the Studio',
    linkTo: '/app/studio',
  },
];

/* ------------------------------ how it works ------------------------------ */

export interface Step {
  n: string;
  title: string;
  desc: string;
}

export const STEPS: Step[] = [
  {
    n: '01',
    title: 'Create Org & Event',
    desc: 'Set up your organization, invite team members with role-based permissions, and create an event category.',
  },
  {
    n: '02',
    title: 'Import & Validate',
    desc: 'Upload CSV or XLSX files, map columns automatically, inspect duplicates, and export error reports if needed.',
  },
  {
    n: '03',
    title: 'Generate, Send & Verify',
    desc: 'Run background PDF generation, download ZIPs or combined PDFs, send emails, and verify online via QR.',
  },
];

/* ------------------------------ comparison ------------------------------ */

export const WITHOUT_ITEMS: { title: string; sub: string }[] = [
  { title: 'Design each certificate manually in Canva or Photoshop', sub: 'Hours of work per event' },
  { title: 'Export, rename, and email 500+ PDFs one by one', sub: 'Prone to mistakes & duplicates' },
  { title: 'No way to verify if a certificate is genuine', sub: 'Fraud goes undetected' },
  { title: 'Data stored in spreadsheets — no audit trail', sub: 'Hard to track revocations' },
  { title: 'No background retries or delivery history', sub: 'Failed sends go unnoticed' },
];

export const WITH_ITEMS: { title: string; sub: string }[] = [
  { title: 'Upload CSV/XLSX → validate & map in seconds', sub: 'Templated, branded, error-checked' },
  { title: 'Background workers generate 10,000+ PDFs', sub: 'Progress tracking, pause & retry' },
  { title: 'QR code + unique ID on every certificate', sub: 'Database-backed instant verification' },
  { title: 'Full audit log & versioned templates', sub: 'Previously issued certs stay intact' },
  { title: 'Revoke, reissue & export anytime', sub: 'Individual PDF, ZIP & combined PDF' },
];

/* ------------------------------ security ------------------------------ */

export interface SecurityItem {
  icon: 'lock' | 'fingerprint' | 'badge' | 'scroll' | 'users' | 'activity';
  title: string;
  desc: string;
}

export const SECURITY_ITEMS: SecurityItem[] = [
  {
    icon: 'lock',
    title: 'Tenant isolation',
    desc: 'Every query is strictly scoped to your organization ID so workspaces never cross paths.',
  },
  {
    icon: 'fingerprint',
    title: 'Hashed verification tokens',
    desc: 'QR codes carry opaque verification URLs — never exposing raw private participant data.',
  },
  {
    icon: 'badge',
    title: 'Immutable template versions',
    desc: 'Published template versions remain locked for every certificate previously generated.',
  },
  {
    icon: 'scroll',
    title: 'Full audit trail',
    desc: 'Track authentication, imports, generation, downloads, revocations, and reissues.',
  },
  {
    icon: 'users',
    title: 'Role-based access',
    desc: 'Backend-enforced Owner, Admin, Editor, and Viewer permissions across all resources.',
  },
  {
    icon: 'activity',
    title: 'Background resilience',
    desc: 'Idempotent generation jobs with retry tracking, safe cancellation, and error logs.',
  },
];

/* ------------------------------ use cases ------------------------------ */

export interface UseCase {
  id: string;
  tab: string;
  icon: 'graduation' | 'trophy' | 'briefcase';
  title: string;
  titleAccent: string;
  desc: string;
  bullets: string[];
  stat: string;
  statLabel: string;
  image: string;
  imageAlt: string;
  chip: string;
}

export const USE_CASES: UseCase[] = [
  {
    id: 'universities',
    tab: 'Universities',
    icon: 'graduation',
    title: 'Credentials that outlast',
    titleAccent: 'the ceremony',
    desc: 'Issue degree, workshop, and co-curricular certificates with structured audit trails. Students verify them in one scan with privacy controls.',
    bullets: [
      'Bulk semester issuance from CSV / XLSX rosters',
      'Department & registrar roles with RBAC',
      'Permanent QR verification portal',
      'Individual PDF, ZIP & combined PDF exports',
    ],
    stat: '10K+',
    statLabel: 'participants per import batch',
    image: '/images/graduation.jpg',
    imageAlt: 'Graduates celebrating at a university commencement ceremony',
    chip: 'Verified credential',
  },
  {
    id: 'hackathons',
    tab: 'Hackathons',
    icon: 'trophy',
    title: 'From closing pitch to',
    titleAccent: 'verified winners',
    desc: 'Track participation, winners, runner-ups, mentors, volunteers, and speakers across separate templates inside the same hackathon.',
    bullets: [
      'Track-specific templates for winners & participants',
      'Logo, signature, stamp & QR drag-and-drop',
      'Instant revocation and reissue if names change',
      'Configurable duplicate detection rules',
    ],
    stat: '9',
    statLabel: 'dynamic template placeholders',
    image: '/images/hackathon.jpg',
    imageAlt: 'Participants coding on laptops during a hackathon',
    chip: 'Winner · Best AI Track',
  },
  {
    id: 'corporate',
    tab: 'Training providers',
    icon: 'briefcase',
    title: 'Cohort completion,',
    titleAccent: 'without the chase',
    desc: 'Automate certificate generation after every workshop, webinar, bootcamp, and compliance module with full delivery and verification logs.',
    bullets: [
      'Completion certificates with issue & completion dates',
      'Role-based access for trainers and reviewers',
      'Audit-ready logs of issuance & verification',
      'Resend / Amazon SES email integration support',
    ],
    stat: '100%',
    statLabel: 'database-backed verification',
    image: '/images/corporate.jpg',
    imageAlt: 'Professionals attending a training workshop',
    chip: 'Completion · Verified',
  },
];

/* ------------------------------ testimonials ------------------------------ */

export interface Testimonial {
  quote: string;
  name: string;
  role: string;
  initials: string;
  bg: string;
  fg: string;
}

export const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      'Importing participant sheets with validation and downloadable error reports eliminated hours of manual spreadsheet cleanup before issuance.',
    name: 'Priya Sharma',
    role: 'Program Coordinator, TechBootcamp',
    initials: 'PS',
    bg: '#F9C35B',
    fg: '#0B1226',
  },
  {
    quote:
      'Having separate template versions for winners, speakers, and participants inside VeridOxx made our annual hackathon wrap-up effortless.',
    name: 'Arjun Mehta',
    role: 'Lead Organizer, HackFest',
    initials: 'AM',
    bg: '#6D78F2',
    fg: '#FFFFFF',
  },
  {
    quote:
      'Being able to revoke and reissue a certificate while keeping the full audit history gives our academic office real confidence.',
    name: 'Dr. Kavita Rao',
    role: 'Dean of Academics, Meridian Institute',
    initials: 'KR',
    bg: '#2E9E68',
    fg: '#FFFFFF',
  },
];

/* ------------------------------ FAQs ------------------------------ */

export interface Faq {
  q: string;
  a: string;
}

export const FAQS: Faq[] = [
  {
    q: 'Can participants verify a certificate without an account?',
    a: 'Yes. Every generated certificate carries a unique ID and QR code pointing to the public verification page. Anyone can scan the QR or enter the ID manually to check the live database status.',
  },
  {
    q: 'What happens if a certificate needs to be corrected or revoked?',
    a: 'Authorized team members (Owner, Admin, or Editor) can revoke or reissue certificates from the Certificate Library. Revocation immediately updates the public verification status to Revoked, and every action is recorded in the audit log.',
  },
  {
    q: 'How are templates versioned?',
    a: 'When you publish a template version, it becomes immutable for all certificates generated from it. Editing the template creates a new version so historical certificates remain faithful to what was issued.',
  },
  {
    q: 'How does bulk generation handle 10,000+ participants?',
    a: 'Large batches are never generated synchronously inside an HTTP request. VeridOxx queues generation jobs in background workers with progress tracking, error reporting, idempotency, retries, and safe cancellation.',
  },
  {
    q: 'Does VeridOxx silently discard invalid CSV or XLSX rows?',
    a: 'Never. Every import reports valid, invalid, duplicate, and total record counts. You can inspect validation errors and download an error report before generating certificates.',
  },
  {
    q: 'How does duplicate detection work?',
    a: 'Duplicate detection is configurable (for example by email, roll number, or custom key). Identical names alone are never treated as duplicates.',
  },
  {
    q: 'How does email delivery work when credentials are not configured?',
    a: 'VeridOxx supports Resend and Amazon SES. It never fakes successful email delivery — if SMTP/API credentials are missing, email jobs are explicitly recorded as pending configuration.',
  },
];

/* ------------------------------ misc ------------------------------ */

export const TEMPLATE_THEME_LABELS: Record<ThemeId, string> = {
  gold: 'Midnight Gold',
  indigo: 'Royal Indigo',
  forest: 'Evergreen',
  onyx: 'Onyx & Gold',
};
