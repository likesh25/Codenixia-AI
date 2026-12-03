# Codenixia AI – AI-Powered Business & Course Automation Assistant

Full-stack web app for **Codenixia AI** (fictional educational organization; built for the Codenixia Round-1 AI/LLM/Automation Internship Practical Assessment). It combines a React + Tailwind SaaS frontend, a **Google Gemini** course-advisory chatbot, validated lead capture on **Neon Postgres**, **Resend** email notifications, and a password-protected **Admin Dashboard**.

## Features

- **AI Chatbot:** server-side Gemini (`google-genai`), grounded in verified course data, session history + reset (`/api/chat/reset`), safe fallbacks when the API key is missing or requests fail.
- **Lead Capture:** client + server validation (name, email, phone, course, message), 15-min duplicate protection per email+course, durable Postgres storage even if email fails, sliding-window rate limiting.
- **Email Automation:** new-lead alerts via **Resend HTTP API** (no SMTP); failed/unsent alerts flagged in the dashboard for manual retry; leads never lost if email fails.
- **Admin Dashboard** (`/admin/login`, `/admin/dashboard`): Werkzeug password hashing, secure session cookies, CSRF, `@admin_required`; KPI cards; course-wise distribution; recent chat activity; search/filter/sort; lead detail modal; **Retry Email**; **Course Manager** (add/edit/activate/reorder/delete courses in Postgres); logout. JSON APIs: `/api/admin/session`, `/api/admin/login`, `/api/admin/dashboard`, `/api/admin/courses`.
## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend | Python 3, Flask 3, Gunicorn |
| Frontend | React 19, React Router 7, Tailwind CSS 4, Vite |
| AI | Google Gemini API (`google-genai`) |
| Database | **Neon Postgres** (SQLAlchemy Core + psycopg 3) |
| Email | Resend HTTP API (`urllib`, `email.message.EmailMessage`) |
| Security | Werkzeug hashing, session CSRF, rate limiting, `ProxyFix` |
| Testing | pytest (Gemini/Resend mocked) |
| Deployment | Render Web Service + Render Blueprint (`render.yaml`) + Neon |

## Architecture

![Codenixia AI System Architecture](docs/architecture.png)

1. **Users / Client UI** → 2. **React frontend** (`frontend/src`) → 3. **Flask backend** (`app.py`, `services/`, `database/db.py`, validation + rate limiting) → 4. **Externals:** Gemini API, Resend API, **Neon Postgres**. Core APIs: `POST /api/chat`, `POST /api/leads`, `GET /health`, `/api/*`, `/admin/*`.

## Getting Started

**Prerequisites:** Python 3, Node.js 20+, npm, a **Neon Postgres** database (required; SQLite not supported).

```bash
git clone <your-github-repo-url>
cd <repo-folder>

python -m venv .venv
.venv\Scripts\Activate.ps1      # Windows PowerShell
source .venv/bin/activate       # macOS/Linux
pip install -r requirements.txt

cd frontend && npm install && npm run build && cd ..

cp .env.example .env            # then fill in values; never commit .env
```

### Run locally (two terminals)

```bash
# Terminal 1 — Flask API
python app.py

# Terminal 2 — Vite dev server (proxies /api, /admin/api, /static to Flask)
cd frontend && npm run dev
```

Open `http://127.0.0.1:5173` (admin: `http://127.0.0.1:5173/admin/login`). Production preview: `npm run build && npm run preview`. WSGI (Linux/macOS): `gunicorn -c gunicorn.conf.py app:app`.

## Database

**Neon Postgres only.** `DATABASE_URL` required; app refuses to start otherwise. `init_db()` creates tables/indexes on startup; no manual migrations. Tables: **`courses`**, **`leads`**, **`chat_activity`**. All queries use SQLAlchemy parameter binding. (`TEST_DATABASE_URL` / `TEST_DATABASE_URL_UNPOOLED` point pytest at a **separate Neon test branch**.)

## Deployment (Render + Neon)

Single Render **Web Service** (React + Flask/Gunicorn, one origin) + **Neon Postgres**.



