# Codenixia AI – AI-Powered Business & Course Automation Assistant

**Codenixia AI** is a full-stack web application built for **Codenixia AI** (fictional educational organization) as part of the Codenixia Round-1 AI/LLM/Automation Internship Practical Assessment. It unifies a responsive **React + Tailwind CSS** SaaS frontend, a Google Gemini-powered course advisory chatbot, a validated lead capture pipeline backed by Neon Postgres, automated Resend HTTP API email notifications, and a password-protected admin dashboard.

---

## 1. Project Overview

Prospective students exploring technology training programs frequently have questions about course scope, durations, and suitability before committing to an inquiry. **Codenixia AI** provides immediate, catalog-grounded AI assistance alongside structured lead capture and automated admissions notifications so that every visitor inquiry is captured, persisted, and surfaced to the academy team.

---

## 2. Problem Statement

Educational institutions and training academies often face:
- Delayed responses to prospective student questions outside business hours.
- Unstructured or lost lead submissions when forms lack validation or durable persistence.
- Manual notification bottlenecks between website inquiries and admissions teams.
- Lack of centralized visibility into incoming leads, course demand, and chat engagement.

---

## 3. Objectives

- Deliver a responsive, modern SaaS web interface for **Codenixia AI**.
- Integrate a server-side **Google Gemini** chatbot grounded strictly in verified academy course data.
- Capture, validate, deduplicate, and persist student leads in **Neon Postgres** (the only supported database).
- Automate administrator email alerts via the **Resend HTTP API** without losing leads if email delivery fails.
- Provide a secure, password-protected **Admin Dashboard** with analytics, search, filtering, sorting, and email retry controls.
- Prepare the codebase for GitHub version control and a split **Render** deployment (static frontend + API) with **Neon Postgres**.

---

## 4. Features

- **Modern React SaaS Interface:** A single-page React application styled with Tailwind CSS, featuring a responsive hero, animated program cards, an interactive AI chat console, a validated inquiry form, and a protected admin workspace.
- **Google Gemini AI Chatbot:**
  - Server-side integration using the official `google-genai` Python SDK.
  - Configurable model via `GEMINI_MODEL` environment variable.
  - Session-scoped conversation history and reset support (`/api/chat/reset`).
  - Grounded system prompt preventing fabricated prices, certifications, or placement guarantees.
  - Graceful fallback responses and logging when the API key is missing or requests fail/time out.
- **Lead Capture & Validation:**
  - Client-side and server-side validation for Full Name, Email, Phone Number, Interested Course, and Message.
  - 15-minute duplicate submission protection per email and course.
  - Durable Postgres persistence even when email delivery fails or is unconfigured.
- **Email Automation (Resend HTTP API):**
  - Sends `New Lead Received – Codenixia AI` notifications with full lead details and UTC timestamp.
  - Uses Resend's HTTPS API (port `443`) instead of SMTP, so it works reliably on Render where outbound SMTP is often blocked or throttled.
  - Clear warning reporting and dashboard retry capability when email delivery fails or credentials are unset.
- **Protected Admin Dashboard:**
  - Werkzeug password hashing, secure session cookies, CSRF protection, and `@admin_required` route guards.
  - JSON admin APIs consumed by the React client (`/api/admin/session`, `/api/admin/login`, `/api/admin/dashboard`, `/api/admin/courses`).
  - Admins can add, edit, activate/hide, reorder, and delete dynamic courses stored in Postgres (`CourseManager` UI + `/api/admin/courses` CRUD).
  - KPI cards (Total Leads, 7-day Recent Leads, Chat Activity, Unsent Email Alerts).
  - Course-wise lead distribution progress bars and Recent AI Chat Activity feed.
  - Search by keyword, filter by course or email status, sort submissions, inspect individual lead details in a modal, and retry failed email notifications.

---

## 5. Technology Stack

| Layer | Technology |
| --- | --- |
| **Backend** | Python 3, Flask 3 |
| **Frontend** | React 19, React Router 7, Tailwind CSS 4, Vite |
| **AI Integration** | Google Gemini API (`google-genai` SDK) |
| **Database** | Neon Postgres (SQLAlchemy Core + psycopg 3) |
| **Automation** | Resend HTTP API via Python `urllib` & `email.message.EmailMessage` |
| **Security** | Werkzeug password hashing, session CSRF tokens, sliding-window rate limiter, `ProxyFix` |
| **Testing** | `pytest` (unit + integration tests with mocked Gemini/Resend) |
| **Deployment** | Render **Web Service** (full-stack React + Flask/Gunicorn, one origin), Neon Postgres, Render Blueprint (`render.yaml`) |

---

## 6. System Architecture

![Codenixia AI System Architecture](docs/architecture.png)

The system separates responsibilities into four clean layers:
1. **Users & Client UI:** Prospective students and administrators interacting over desktop or mobile browsers.
2. **React Frontend:** Vite-built React single-page application with Tailwind CSS, client-side routing, an interactive chat console, validated inquiry form, and admin dashboard views.
3. **Flask Backend:** SPA shell rendering plus JSON APIs for chat, leads, auth, and dashboard data. Validation & rate limiting (`services/validation.py`, `services/rate_limiter.py`), AI service (`services/ai_service.py`), Resend email service (`services/email_service.py`), and SQLAlchemy repository (`database/db.py`).
4. **External & Persistence Layer:** Google Gemini API, Resend email API, and **Neon Postgres** (`leads` and `chat_activity` tables).

---

## 7. Data Flow Explanation

1. **AI Chatbot Flow:**  
   `Website Visitor → Frontend Chat UI → POST /api/chat (CSRF + Rate Limit + Validation) → services/ai_service.py → Google Gemini API → Postgres (chat_activity) → JSON Response`
2. **Lead Capture & Email Automation Flow:**  
   `Website Visitor → Lead Form → POST /api/leads (CSRF + Rate Limit + Validation + Duplicate Check) → Postgres (leads) → services/email_service.py (Resend HTTP API) → Update email_status in Postgres → JSON Confirmation / Warning`
3. **Admin Dashboard Flow:**  
   `Administrator → GET/POST /api/admin/login (Password Hash Check + Session Auth) → GET /api/admin/dashboard → Parameterized SQLAlchemy Queries (leads, metrics, chat_activity) → Dashboard UI / Lead Detail Modal / POST Retry Email`

---

## 8. Project Folder Structure

```text
.
├── app.py                     # Flask application factory, SPA shell, JSON APIs, auth & CSRF
├── config.py                  # Environment configuration
├── gunicorn.conf.py           # Gunicorn WSGI settings for Linux/Render deployment
├── Procfile                   # Production process definition for Render
├── render.yaml                # Render Blueprint: single full-stack Web Service + Neon Postgres
├── pytest.ini                 # Pytest path configuration
├── requirements.txt           # Python dependencies
├── .env.example               # Documented environment variable template
├── .gitignore                 # Excludes .env, .venv, node_modules, build output, *.db, etc.
├── README.md                  # Full project documentation
├── database/
│   ├── __init__.py
│   └── db.py                  # SQLAlchemy schema, CRUD & dashboard metrics (Neon Postgres)
├── services/
│   ├── __init__.py
│   ├── ai_service.py          # Google Gemini API client, system prompt & fallback logic
│   ├── email_service.py       # Resend HTTP API email builder & delivery service
│   ├── rate_limiter.py        # Thread-safe sliding-window rate limiter
│   └── validation.py          # Input sanitization & validation helpers
├── frontend/
│   ├── package.json           # React/Vite/Tailwind dependencies and scripts
│   ├── vite.config.js         # Vite build + dev-server proxy configuration
│   ├── index.html             # Vite development entry document
│   ├── public/
│   │   └── logo.png           # Brand icon served by the frontend host
│   └── src/
│       ├── main.jsx           # React root
│       ├── App.jsx            # Routes, providers, scroll management
│       ├── index.css          # Tailwind import, design tokens & utilities
│       ├── components/        # Shared UI, navigation, footer
│       ├── context/           # App bootstrap/config context
│       ├── layouts/           # Public page layout
│       ├── lib/               # API client, formatting, course visuals
│       ├── pages/             # Landing, admin login, admin dashboard
│       └── sections/          # Hero, About, Courses, Chat, Contact
├── static/
│   └── images/
│       └── logo.png           # Brand PNG icon
├── templates/
│   └── spa.html               # API-rendered fallback shell (no-JS snapshot)
├── docs/
│   ├── architecture.png       # System architecture diagram
│   └── demo_script.md         # 5-7 minute live demonstration script
└── tests/
    ├── conftest.py
    ├── test_validation_and_db.py
    └── test_routes_and_integrations.py
```

---

## 9. Installation Instructions

```bash
# 1. Clone the repository
git clone <your-github-repo-url>
cd <repo-folder>

# 2. Create and activate a virtual environment
python -m venv .venv
# On Windows (PowerShell):
.venv\Scripts\Activate.ps1
# On macOS/Linux:
source .venv/bin/activate

# 3. Install Python dependencies
pip install -r requirements.txt

# 4. Install frontend dependencies and build the React app
cd frontend
npm install
npm run build
cd ..
```

> Requires **Node.js 20+** and npm for the React frontend.

---

## 10. Environment Variable Setup

Copy `.env.example` to `.env` and fill in your values (never commit `.env` to Git):

```bash
cp .env.example .env
```

Supported environment variables:

| Variable | Purpose | Default / Example |
| --- | --- | --- |
| `SECRET_KEY` | Flask session & CSRF signing secret | Long random hex string |
| `SESSION_COOKIE_SECURE` | Set `true` behind HTTPS in production | `false` (local) / `true` (Render) |
| `DATABASE_URL` | **Required.** Neon pooled Postgres connection string for app traffic | `postgresql://user:pass@...-pooler.neon.tech/neondb?sslmode=require` |
| `DATABASE_URL_UNPOOLED` | Neon direct connection string for schema creation | `postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require` |
| `TEST_DATABASE_URL` | Separate Neon branch used by `pytest` (never production) | `postgresql://user:pass@...-pooler.neon.tech/neondb?sslmode=require` |
| `TEST_DATABASE_URL_UNPOOLED` | Direct URL for the test branch schema setup | Same branch, non-pooled URL |
| `FRONTEND_ORIGINS` | Comma-separated allowed browser origins for CORS | e.g. `https://bizassist-ai-frontend.onrender.com` |
| `CROSS_SITE_COOKIES` | Use `SameSite=None; Secure` cookies for a split frontend/API deployment | `false` (local) / `true` (split Render) |
| `GEMINI_API_KEY` | Google Gemini API key | Required for live AI responses |
| `GEMINI_MODEL` | Gemini model ID | `gemini-3.5-flash-lite` |
| `GEMINI_TIMEOUT_SECONDS` | API timeout in seconds | `20` |
| `ADMIN_USERNAME` | Admin login username | `admin` |
| `ADMIN_PASSWORD` | Admin login password (hashed in memory at startup) | Strong secret password |
| `RESEND_API_KEY` | Resend API key (HTTPS email delivery) | `re_...` |
| `RESEND_API_URL` | Resend send-email endpoint | `https://api.resend.com/emails` |
| `SENDER_EMAIL` | Verified `From` address (or `onboarding@resend.dev` for testing) | e.g., `noreply@yourdomain.com` |
| `ADMIN_EMAIL` | Recipient address for new lead notifications | e.g., `admissions@yourdomain.com` |
| `EMAIL_TIMEOUT_SECONDS` | HTTP timeout for the Resend API call | `15` |

---

## 11. Gemini API Configuration

1. Obtain an API key from [Google AI Studio](https://aistudio.google.com/).
2. Set `GEMINI_API_KEY` and `GEMINI_MODEL` (e.g., `gemini-3.5-flash-lite`) in `.env` or Render environment variables.
3. The API key is read exclusively on the server (`config.py` → `services/ai_service.py`) and is never exposed in templates or frontend JavaScript.
4. When `GEMINI_API_KEY` is omitted or the API fails/times out, Codenixia AI returns a verified catalog fallback response rather than failing the request.

---

## 12. Email Configuration (Resend HTTP API)

> **Render does not provide an email service.** Render only hosts the app. This project sends mail through **Resend's HTTPS API** (port `443`), which avoids the outbound SMTP restrictions common on PaaS hosts.

1. Create a free account at [resend.com](https://resend.com/) and generate an API key (`re_...`).
2. Set `RESEND_API_KEY`. Optionally override `RESEND_API_URL` (default `https://api.resend.com/emails`) and `EMAIL_TIMEOUT_SECONDS`.
3. For quick testing, set `SENDER_EMAIL=onboarding@resend.dev` — Resend only delivers this test sender to the email address on your Resend account.
4. For production, verify your domain in Resend and set `SENDER_EMAIL` to an address on that domain (e.g., `noreply@yourdomain.com`).
5. Set `ADMIN_EMAIL` to the inbox that should receive new lead notifications.
6. If the API key or addresses are missing (or placeholder values remain), leads are still stored in Neon with `email_status='not_configured'`, a warning is shown, and no false delivery confirmation is reported.

---

## 13. Database Setup

No manual migration command is required. On application startup, `init_db()` uses SQLAlchemy to create the tables and indexes if absent. **Neon Postgres is the only supported database**; `DATABASE_URL` is required and the app refuses to start without it. `DATABASE_URL_UNPOOLED` is used for schema DDL when provided.

Tables:
- **`courses`**: `id`, `name`, `duration`, `level`, `summary`, `highlights_json`, `is_active`, `sort_order`, `created_at`, `updated_at` (managed from the admin dashboard)
- **`leads`**: `id`, `full_name`, `email`, `phone`, `interested_course`, `message`, `email_status`, `email_error`, `email_sent_at`, `created_at`
- **`chat_activity`**: `id`, `session_id`, `user_message`, `assistant_response`, `status`, `created_at`

All queries use SQLAlchemy parameter binding (never string-interpolated user input).

---

## 14. How to Run Locally

For production, React and Flask are served by the same Render Web Service on one origin. Local development still uses two terminals.

Terminal 1 — Flask API server (connects to Neon via `DATABASE_URL`):

```bash
python app.py
```

Terminal 2 — Vite dev server (proxies `/api`, `/admin/api`, and `/static` to Flask):

```bash
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5173` (including `http://127.0.0.1:5173/admin/login`). Changes under `frontend/src` hot-reload instantly while all data still comes from the Flask backend.

To preview the production frontend build locally:

```bash
cd frontend
npm run build
npm run preview
```

For production WSGI testing on Linux/macOS:

```bash
gunicorn -c gunicorn.conf.py app:app
```

---

## 15. Admin Dashboard Instructions

1. Ensure `ADMIN_USERNAME` and `ADMIN_PASSWORD` (or `ADMIN_PASSWORD_HASH`) are set in `.env`.
2. Navigate to `/admin/login`.
3. Sign in to view `/admin/dashboard`:
   - Inspect KPI summary cards and course-wise distribution.
   - Search leads by name, email, phone, or message.
   - Filter by course or email delivery status (`sent`, `failed`, `not_configured`).
   - Sort by newest, oldest, or alphabetical name order.
   - Click **View** on any lead to inspect full details in a modal.
   - Click **Retry Email** on any unsent lead once Resend credentials are active.
   - Click **Logout** to clear the authenticated session.

---

## 16. Testing Instructions

Run the automated test suite with `pytest`:

```bash
pytest -v
```

Tests run against a **dedicated Neon test branch**, not SQLite and not production. Set `TEST_DATABASE_URL` (pooled) and `TEST_DATABASE_URL_UNPOOLED` (direct) in `.env` before running. Each test drops and recreates the schema on that branch.

**What is covered by the test suite:**
- Input validation, sanitization, and database CRUD/persistence across re-initialization.
- Landing page rendering, health endpoint, CSRF enforcement, and rate limiting.
- Chatbot session conversation context & error handling (with `google.genai.Client` mocked when live API credentials are absent) and fallback behavior without a key.
- Lead submission persistence, duplicate detection, email success and email failure resilience (with the Resend HTTP call mocked when live credentials are absent).
- Admin authentication enforcement, search/course filters, email retry endpoint, and logout.

> **Important Note:** Automated tests verify Gemini API and Resend integrations using mocks when external credentials are not present. Live end-to-end verification with real `GEMINI_API_KEY` and a real `RESEND_API_KEY` should be run after setting those environment variables.

---

## 17. Render + Neon Deployment Instructions

> **Architecture:** one Render **Web Service** (`type: web`, dynamic web app) serving React + Flask API on a single origin, plus **Neon Postgres**. No CORS, no `SameSite=None`, no Render persistent disk. `CROSS_SITE_COOKIES=false`.

### 1. Create the Neon database

1. Create a free project at [neon.tech](https://neon.tech/).
2. Copy both strings from Neon:
   - **pooled** `DATABASE_URL` (host has `-pooler`) for app traffic
   - **direct/unpooled** `DATABASE_URL_UNPOOLED` for schema creation

### 2. Deploy via `render.yaml` Blueprint

1. Push this repository to GitHub (verify `.env`, `.env.local`, `.neon`, `*.db`, `node_modules/`, `static/app/` are excluded).
2. In Render, choose **New + → Blueprint**. `render.yaml` creates one `type: web` service `codenixia-ai`.
3. Fill in `sync: false`: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `GEMINI_API_KEY`, `ADMIN_PASSWORD`, `RESEND_API_KEY`, `SENDER_EMAIL`, `ADMIN_EMAIL`.
4. Deploy and verify `GET /health` returns `{"status": "ok", "database": "connected"}`; UI served at `/`, API under `/api/*`.

### 3. Manual setup (if not using the Blueprint) — choose **Web Service**

- **Root Directory:** repository root
- **Build Command:** `pip install -r requirements.txt && cd frontend && npm ci && npm run build`
- **Start Command:** `gunicorn -c gunicorn.conf.py app:app`
- **Health Check Path:** `/health`
- **Env vars:** `SECRET_KEY`, `SESSION_COOKIE_SECURE=true`, `CROSS_SITE_COOKIES=false`, `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `GEMINI_API_KEY`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `RESEND_API_KEY`, `SENDER_EMAIL`, `ADMIN_EMAIL`
- **No** `FRONTEND_ORIGINS`, **no** `VITE_API_BASE_URL` needed (same origin), **no** persistent disk.

> Free Render web services sleep after ~15 minutes idle. Upgrade to Starter ($7/mo) for always-on.

---

## 18. Limitations and Future Scope

- **In-Memory Rate Limiting:** Rate limits and chat history are per-process; horizontally scaling the API would require a shared Redis store for rate limits and sessions.
- **Split-Deployment Cookies:** A separate frontend/API origin requires `CROSS_SITE_COOKIES=true` (SameSite=None) and correct `FRONTEND_ORIGINS`. Custom domains under one parent domain (e.g. `app.example.com` + `api.example.com`) behave most reliably.
- **SPA Client Rendering:** The React client renders in the browser; the API still provides a bootstrap payload and a no-JavaScript fallback snapshot. A future enhancement could add full server-side rendering (SSR) for richer SEO.
- **No Automated Email Queue:** Failed email notifications are flagged for manual admin retry rather than retried automatically by a background job queue.
- **Future Enhancements:**
  - Managed schema migrations (Alembic) for Postgres.
  - CSV/JSON lead export and lead status workflow (`New`, `Contacted`, `Enrolled`).
  - Asynchronous task queue for scheduled follow-up reminders.
  - Multi-user role-based admin accounts.
