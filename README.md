<div align="center">
  <a href="https://www.eleccio.in/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./public/veridoxx-by-eleccio-light.png" />
      <img src="./public/veridoxx-by-eleccio-dark.png" alt="VeridOxx by Eleccio" height="120" />
    </picture>
  </a>

  <h1>VeridOxx by Eleccio</h1>
  <p><strong>Certificate Automation. Simplified.</strong></p>
  <p>
    A production-oriented, multi-tenant certificate automation SaaS built for colleges, hackathons, workshops, webinars, fests, competitions, training providers, and event organizers — powered by <a href="https://www.eleccio.in/"><strong>Eleccio</strong></a>.
  </p>

  <p>
    <a href="https://owliflow.vercel.app"><strong>Live App</strong></a> ·
    <a href="https://owliflow.onrender.com"><strong>Backend API</strong></a> ·
    <a href="https://owliflow.onrender.com/docs"><strong>API Docs (Swagger)</strong></a> ·
    <a href="https://owliflow.onrender.com/api/health"><strong>Health Check</strong></a> ·
    <a href="https://www.eleccio.in/"><strong>Eleccio Website</strong></a>
  </p>
</div>

---

## Features

- **Certificate Studio** — Drag-and-drop visual editor with dynamic placeholders, custom PDF/PNG/JPG backgrounds, and immutable template versioning (editing a published template creates a new version).
- **Bulk & Selective Generation** — Asynchronous background worker queue for bulk PDF generation, selective/manual issuance, and ZIP / combined PDF exports.
- **Participants & Imports** — CSV/XLSX import with automatic column mapping, duplicate detection, and explicit row-level validation reporting (no silent drops).
- **Public Verification (`/verify`)** — Database-backed verification by Certificate ID, QR code scan, or uploaded certificate PDF, returning live status (`Valid`, `Revoked`, `Expired`, `Suspended`, or `Not Found`).
- **Tracked Email Delivery** — Resend / Amazon SES adapter that honestly marks deliveries as `pending_credentials` when API keys are missing.
- **Multi-Tenant Workspace (`/app/*`)** — Overview analytics, Events, Participants & Imports, Certificate Studio, Generation Jobs, Certificate Library, Email Delivery, Audit Logs, and Org & Team Settings.
- **Mobile Responsive** — Responsive workspace with a slide-out navigation drawer.

## Architecture

- **Frontend (`/`)** — React 19, Vite 7, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React, React Router v7.
  - Public routes: `/`, `/about`, `/contact`, `/legal`, `/login`, `/signup`, `/verify`
  - Protected workspace: `/app/*`
- **Backend (`/backend`)** — Python FastAPI modular monolith, SQLAlchemy 2.0, Pydantic v2, ReportLab, Pillow, `qrcode`, OpenPyXL.
  - Database: PostgreSQL in production (`docker-compose.yml`), SQLite zero-friction default for local dev & tests.
  - Storage: Private local filesystem abstraction & S3/R2-compatible adapter with HMAC-signed temporary download URLs.
  - Background queue: Async worker pool for bulk PDF generation & exports.

## Security Controls

- `scrypt` password hashing with per-user random salt and constant-time comparison
- HTTP-only session cookies + Bearer token support + CSRF protection
- Strict backend-enforced RBAC (`owner`, `admin`, `editor`, `viewer`)
- Tenant isolation (`organization_id` scoping on every resource query)
- SHA-256 hashed verification tokens — QR codes never expose raw private participant data
- Immutable published template versions
- Upload file type & size validation, path-traversal protection on storage keys, rate limiting, security headers, and full audit logging

> **Compliance note:** Review applicable Indian DPDP Act requirements (notice, consent, retention, grievance redressal) with legal counsel before production launch.

## Quick Start (Local Development)

### 1. Clone the Repository

```bash
git clone https://github.com/praakkharrrr/VeridOxx.git
cd VeridOxx
```

### 2. Start the Backend API

```powershell
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

API docs: http://127.0.0.1:8000/docs

### 3. Start the Frontend Dev Server

```powershell
npm install
npm run dev
```

Frontend: http://127.0.0.1:5173 (proxies `/api` requests to `http://127.0.0.1:8000`)

### 4. Run Automated Tests

```powershell
backend\.venv\Scripts\python.exe -m pytest backend\tests\test_veridox.py -v
```

### 5. Production Container Setup

Copy `.env.example` to `.env`, set a strong `APP_SECRET_KEY`, configure PostgreSQL / Redis / Resend credentials, then run:

```bash
docker compose up --build -d
```

## Contributing

1. Fork the repo or create a feature branch (`git checkout -b feat/your-feature`).
2. Commit your changes (avoid committing local archives or `.env` files).
3. Open a Pull Request against `main`.

## Contact

**Eleccio Tech LLP**
- **Website:** [www.eleccio.in](https://www.eleccio.in/)
- **Email:** [info@eleccio.in](mailto:info@eleccio.in)
- **LinkedIn:** [linkedin.com/company/eleccio.in](https://www.linkedin.com/company/eleccio.in/home/)
- **Instagram:** [@eleccio.in](https://www.instagram.com/eleccio.in/)
- **Registered Office:** Plot No. 206, Private Flat No. 214, First Floor, Ishwar Apartments, Dwarka, New Delhi — 110078, India

---

<div align="center">
  <sub>© 2026 VeridOxx by <a href="https://www.eleccio.in/">Eleccio</a>. All rights reserved.</sub>
</div>
