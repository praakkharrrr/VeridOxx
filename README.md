# Owliflow

**Certificate Automation. Simplified.**

- **Live App (Vercel):** https://owliflow.vercel.app
- **Backend API (Render):** https://owliflow.onrender.com
- **API Docs (Swagger):** https://owliflow.onrender.com/docs
- **Health Check:** https://owliflow.onrender.com/api/health

Owliflow is a production-oriented, multi-tenant certificate automation SaaS built for colleges, hackathons, workshops, webinars, fests, competitions, training providers, and event organizers.

> **Scope note:** Pricing, subscriptions, billing, payment gateways, and free/paid restrictions are intentionally excluded from this release.

## Architecture

- **Frontend (`/`)**: React 19, Vite 7, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React, React Router v7.
  - Public Marketing & Verification: `/`, `/about`, `/contact`, `/legal`, `/login`, `/signup`, `/verify`
  - Protected Workspace (`/app/*`): Overview (live DB analytics), Events, Participants & Imports, Certificate Studio, Generation Jobs, Certificate Library, Email Delivery, Audit Logs, Org & Team Settings.
- **Backend (`/backend`)**: Python FastAPI modular monolith, SQLAlchemy 2.0, Pydantic v2, ReportLab, Pillow, `qrcode`, OpenPyXL.
  - Database: PostgreSQL in production (`docker-compose.yml`), SQLite zero-friction default for local dev & tests.
  - Background processing: Asynchronous worker queue for bulk PDF generation & ZIP/combined PDF exports.
  - Storage: Private local filesystem abstraction ready for S3-compatible object storage with HMAC-signed temporary download URLs.
  - Email: Resend / Amazon SES adapter — **honestly marks deliveries as `pending_credentials` when API keys are missing**.

## Security Controls

- `scrypt` password hashing with per-user random salt and constant-time comparison
- HTTP-only session cookies + Bearer token support + CSRF cookie generation
- Strict backend-enforced RBAC (`owner`, `admin`, `editor`, `viewer`)
- Tenant isolation (`organization_id` scoping on every resource query)
- SHA-256 hashed verification tokens — QR codes never expose raw private participant data
- Immutable published template versions (editing a published template creates a new version)
- Upload file type & size validation, path-traversal protection on storage keys, rate limiting, security headers, and full audit logging

> **Compliance note:** Review applicable Indian DPDP Act requirements (notice, consent, retention, grievance redressal) with legal counsel before production launch.

## Quick Start (Local Development)

### 1. Start the Backend API

```powershell
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

API docs: http://127.0.0.1:8000/docs

### 2. Start the Frontend Dev Server

```powershell
node node_modules/vite/bin/vite.js
```

Frontend: http://localhost:5173 (proxies `/api` requests to `http://127.0.0.1:8000`)

### 3. Run Automated Tests

```powershell
backend\.venv\Scripts\python.exe -m pytest backend\tests\test_owliflow.py -v
```

### 4. Production Container Setup

Copy `.env.example` to `.env`, set a strong `APP_SECRET_KEY`, configure PostgreSQL/Redis/Resend credentials, then run:

```bash
docker compose up --build -d
```
