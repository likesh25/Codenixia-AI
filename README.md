# BizAssist AI – AI-Powered Business & Course Automation Assistant

**BizAssist AI** is a full-stack web application built for **TechNova Academy** (fictional educational organization) as part of the Codenixia Round-1 AI/LLM/Automation Internship Practical Assessment. It unifies a responsive **React + Tailwind CSS** SaaS frontend, a Google Gemini-powered course advisory chatbot, a validated lead capture pipeline backed by SQLite, automated SMTP email notifications, and a password-protected admin dashboard.

---

## 1. Project Overview

Prospective students exploring technology training programs frequently have questions about course scope, durations, and suitability before committing to an inquiry. **BizAssist AI** provides immediate, catalog-grounded AI assistance alongside structured lead capture and automated admissions notifications so that every visitor inquiry is captured, persisted, and surfaced to the academy team.

---

## 2. Problem Statement

Educational institutions and training academies often face:
- Delayed responses to prospective student questions outside business hours.
- Unstructured or lost lead submissions when forms lack validation or durable persistence.
- Manual notification bottlenecks between website inquiries and admissions teams.
- Lack of centralized visibility into incoming leads, course demand, and chat engagement.

---

## 3. Objectives

- Deliver a responsive, modern SaaS web interface for **TechNova Academy**.
- Integrate a server-side **Google Gemini** chatbot grounded strictly in verified academy course data.
- Capture, validate, deduplicate, and persist student leads in **SQLite**.
- Automate administrator email alerts via **SMTP** without losing leads if email delivery fails.
- Provide a secure, password-protected **Admin Dashboard** with analytics, search, filtering, sorting, and email retry controls.
- Prepare the codebase for GitHub version control and **Render** production deployment with persistent SQLite storage.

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
  - SQLite persistence even when SMTP fails or is unconfigured.
- **SMTP Email Automation:**
  - Sends `New Lead Received – TechNova Academy` notifications with full lead details and UTC timestamp.
  - Supports TLS (`587`) and SSL (`465`) SMTP providers configured purely through environment variables.
  - Clear warning reporting and dashboard retry capability when email delivery fails or credentials are unset.
- **Protected Admin Dashboard:**
  - Werkzeug password hashing, secure session cookies, CSRF protection, and `@admin_required` route guards.
  - JSON admin APIs consumed by the React client (`/api/admin/session`, `/api/admin/login`, `/api/admin/dashboard`).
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
| **Database** | SQLite (`sqlite3` with parameterized queries) |
| **Automation** | Python `smtplib` & `email.message.EmailMessage` |
| **Security** | Werkzeug password hashing, session CSRF tokens, sliding-window rate limiter, `ProxyFix` |
| **Testing** | `pytest` (unit + integration tests with mocked Gemini/SMTP) |
| **Deployment** | Vite production build served by Flask, Gunicorn WSGI, Render Blueprint (`render.yaml`) & `Procfile` |

---

## 6. System Architecture

![BizAssist AI System Architecture](docs/architecture.png)

The system separates responsibilities into four clean layers:
1. **Users & Client UI:** Prospective students and administrators interacting over desktop or mobile browsers.
2. **React Frontend:** Vite-built React single-page application with Tailwind CSS, client-side routing, an interactive chat console, validated inquiry form, and admin dashboard views.
3. **Flask Backend:** SPA shell rendering plus JSON APIs for chat, leads, auth, and dashboard data. Validation & rate limiting (`services/validation.py`, `services/rate_limiter.py`), AI service (`services/ai_service.py`), SMTP service (`services/email_service.py`), and SQLite repository (`database/db.py`).
4. **External & Persistence Layer:** Google Gemini API, SQLite database (`leads` and `chat_activity` tables), and configured SMTP server.

---

## 7. Data Flow Explanation

1. **AI Chatbot Flow:**  
   `Website Visitor → Frontend Chat UI → POST /api/chat (CSRF + Rate Limit + Validation) → services/ai_service.py → Google Gemini API → SQLite (chat_activity) → JSON Response`
2. **Lead Capture & Email Automation Flow:**  
   `Website Visitor → Lead Form → POST /api/leads (CSRF + Rate Limit + Validation + Duplicate Check) → SQLite (leads) → services/email_service.py (SMTP) → Update email_status in SQLite → JSON Confirmation / Warning`
3. **Admin Dashboard Flow:**  
   `Administrator → GET/POST /admin/login (Password Hash Check + Session Auth) → GET /admin/dashboard → Parameterized SQLite Queries (leads, metrics, chat_activity) → Dashboard UI / Lead Detail Modal / POST Retry Email`

---

## 8. Project Folder Structure

```text
.
├── app.py                     # Flask application factory, SPA shell, JSON APIs, auth & CSRF
├── config.py                  # Environment configuration & canonical TechNova Academy catalog
├── gunicorn.conf.py           # Gunicorn WSGI settings for Linux/Render deployment
├── Procfile                   # Production process definition for Render
├── render.yaml                # Render Blueprint (builds React, mounts persistent SQLite disk)
├── pytest.ini                 # Pytest path configuration
├── requirements.txt           # Python dependencies
├── .env.example               # Documented environment variable template
├── .gitignore                 # Excludes .env, .venv, node_modules, build output, *.db, etc.
├── README.md                  # Full project documentation
├── database/
│   ├── __init__.py
│   └── db.py                  # SQLite schema init, parameterized CRUD & dashboard metrics
├── services/
│   ├── __init__.py
│   ├── ai_service.py          # Google Gemini API client, system prompt & fallback logic
│   ├── email_service.py       # SMTP email builder & TLS/SSL delivery service
│   ├── rate_limiter.py        # Thread-safe sliding-window rate limiter
│   └── validation.py          # Input sanitization & validation helpers
├── frontend/
│   ├── package.json           # React/Vite/Tailwind dependencies and scripts
│   ├── vite.config.js         # Vite build + dev-server proxy configuration
│   ├── index.html             # Vite development entry document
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
│   ├── app/                   # Generated Vite build (gitignored; created by npm run build)
│   └── images/
│       └── logo.svg           # Brand SVG icon
├── templates/
│   └── spa.html               # SPA shell, bootstrap payload & no-JS fallback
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
| `DATABASE_PATH` | SQLite file path | `instance/bizassist.db` (local) / `/var/data/bizassist.db` (Render) |
| `GEMINI_API_KEY` | Google Gemini API key | Required for live AI responses |
| `GEMINI_MODEL` | Gemini model ID | `gemini-3.5-flash-lite` |
| `GEMINI_TIMEOUT_SECONDS` | API timeout in seconds | `20` |
| `ADMIN_USERNAME` | Admin login username | `admin` |
| `ADMIN_PASSWORD` | Admin login password (hashed in memory at startup) | Strong secret password |
| `SMTP_HOST` | Outbound SMTP server hostname | e.g., `smtp.gmail.com` |
| `SMTP_PORT` | SMTP port (`587` STARTTLS or `465` SSL) | `587` |
| `SMTP_USERNAME` | SMTP authentication username | Your SMTP login |
| `SMTP_PASSWORD` | SMTP password or app password | Your SMTP app password |
| `SENDER_EMAIL` | Email `From` header address | e.g., `noreply@yourdomain.com` |
| `ADMIN_EMAIL` | Recipient address for new lead notifications | e.g., `admissions@yourdomain.com` |

---

## 11. Gemini API Configuration

1. Obtain an API key from [Google AI Studio](https://aistudio.google.com/).
2. Set `GEMINI_API_KEY` and `GEMINI_MODEL` (e.g., `gemini-3.5-flash-lite`) in `.env` or Render environment variables.
3. The API key is read exclusively on the server (`config.py` → `services/ai_service.py`) and is never exposed in templates or frontend JavaScript.
4. When `GEMINI_API_KEY` is omitted or the API fails/times out, BizAssist AI returns a verified catalog fallback response rather than failing the request.

---

## 12. SMTP Configuration

1. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SENDER_EMAIL`, and `ADMIN_EMAIL`.
2. For Gmail, enable 2-Step Verification and create an App Password for `SMTP_PASSWORD` with `SMTP_HOST=smtp.gmail.com` and `SMTP_PORT=587`.
3. For SSL on port `465`, `SMTP_USE_SSL` automatically defaults to `true`.
4. If SMTP credentials are missing or placeholder values remain, leads are still stored in SQLite with `email_status='not_configured'`, a warning is shown, and no false delivery confirmation is reported.

---

## 13. Database Setup

No manual migration command is required. On application startup, `init_db(app_config.database_path)` automatically creates the parent directory and initializes two SQLite tables if absent:
- **`leads`**: `id`, `full_name`, `email`, `phone`, `interested_course`, `message`, `email_status`, `email_error`, `email_sent_at`, `created_at`
- **`chat_activity`**: `id`, `session_id`, `user_message`, `assistant_response`, `status`, `created_at`

All queries use parameterized SQLite placeholders (`?`).

---

## 14. How to Run Locally

### Option A: Production-style build (single Flask server)

```bash
# From the repository root:
cd frontend && npm run build && cd ..
python app.py
```

Open `http://127.0.0.1:5000` in your browser. Flask serves the Vite build from `static/app` and exposes the JSON APIs.

### Option B: Frontend hot-reload development (two terminals)

Terminal 1 — Flask API server:

```bash
python app.py
```

Terminal 2 — Vite dev server (proxies `/api`, `/admin/api`, and `/static` to Flask):

```bash
cd frontend
npm run dev
```

Open `http://127.0.0.1:5173`. Changes under `frontend/src` hot-reload instantly while all data still comes from the Flask backend.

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
   - Click **Retry Email** on any unsent lead once SMTP credentials are active.
   - Click **Logout** to clear the authenticated session.

---

## 16. Testing Instructions

Run the automated test suite with `pytest`:

```bash
pytest -v
```

**What is covered by the test suite:**
- Input validation, sanitization, and database CRUD/persistence across re-initialization.
- Landing page rendering, health endpoint, CSRF enforcement, and rate limiting.
- Chatbot session conversation context & error handling (with `google.genai.Client` mocked when live API credentials are absent) and fallback behavior without a key.
- Lead submission persistence, duplicate detection, SMTP success and SMTP failure resilience (with `smtplib.SMTP` mocked when live SMTP credentials are absent).
- Admin authentication enforcement, search/course filters, email retry endpoint, and logout.

> **Important Note:** Automated tests verify Gemini API and SMTP integrations using mocks when external credentials are not present. Live end-to-end verification with real `GEMINI_API_KEY` and real `SMTP_*` credentials should be run after setting those environment variables.

---

## 17. Render Deployment Instructions

> **Persistence Note:** Render's default filesystem is ephemeral and resets on redeploys/restarts. Do **not** store the SQLite database inside the ephemeral app directory in production. Mount a Render Persistent Disk (e.g., at `/var/data`) and set `DATABASE_PATH=/var/data/bizassist.db`.

### Option A: Deploy via `render.yaml` Blueprint

1. Push this repository to GitHub (verify `.env` and `*.db` are excluded by `.gitignore`).
2. In the [Render Dashboard](https://dashboard.render.com/), click **New + → Blueprint** and select your repository.
3. Render automatically reads `render.yaml`, provisions a `1 GB` persistent disk at `/var/data`, sets `DATABASE_PATH=/var/data/bizassist.db`, and uses `gunicorn -c gunicorn.conf.py app:app`.
4. Fill in the `sync: false` secret environment variables (`GEMINI_API_KEY`, `ADMIN_PASSWORD`, `SMTP_HOST`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SENDER_EMAIL`, `ADMIN_EMAIL`).
5. Trigger deploy and verify `/health` returns `{"status": "ok", "database": "connected"}`.

### Option B: Manual Render Web Service Setup

- **Build Command:** `pip install -r requirements.txt && cd frontend && npm ci && npm run build`
- **Start Command:** `gunicorn -c gunicorn.conf.py app:app`
- **Health Check Path:** `/health`
- **Persistent Disk:** Mount at `/var/data` and configure `DATABASE_PATH=/var/data/bizassist.db`.
- **Environment Variables:** Add all 12 variables listed in Section 10 (set `SESSION_COOKIE_SECURE=true`).

---

## 18. Limitations and Future Scope

- **Single-Node SQLite & In-Memory Rate Limiting:** SQLite with a Render Persistent Disk works well for single-instance starter deployments; scaling horizontally across multiple instances would require migrating to managed PostgreSQL and a shared Redis store for rate limits and sessions.
- **SPA Client Rendering:** The React client renders in the browser; the server provides a bootstrap payload and a no-JavaScript fallback snapshot. A future enhancement could add full server-side rendering (SSR) for richer SEO.
- **No Automated Email Queue:** Failed SMTP notifications are flagged for manual admin retry rather than retried automatically by a background job queue.
- **Future Enhancements:**
  - PostgreSQL (`SQLAlchemy`) support alongside SQLite.
  - CSV/JSON lead export and lead status workflow (`New`, `Contacted`, `Enrolled`).
  - Asynchronous task queue for scheduled follow-up reminders.
  - Multi-user role-based admin accounts.
