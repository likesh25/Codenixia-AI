# Codenixia AI – 5–7 Minute Demonstration Script

**Organization:** Codenixia AI
**Product:** Codenixia AI – AI-Powered Business & Course Automation Assistant
**Target Duration:** 6 minutes

---

## Pre-Demo Checklist (30 seconds before presenting)

1. Confirm `.env` is populated with `SECRET_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and valid Resend email settings (`RESEND_API_KEY`, `SENDER_EMAIL`, `ADMIN_EMAIL`).
2. Start the backend and frontend locally:
   ```bash
   python app.py
   ```
   ```bash
   cd frontend && npm run dev
   ```
   *(Or on Render: static frontend + `gunicorn -c gunicorn.conf.py app:app` API)*
3. Open two browser tabs:
   - Tab 1: `http://127.0.0.1:5173/` (Public Website)
   - Tab 2: `http://127.0.0.1:5173/admin/login` (Admin Portal)
   - Optional Tab 3: Admin inbox (`ADMIN_EMAIL`) to show real-time Resend email notification arrival.

---

## Segment 1: Project Introduction (0:00 – 0:45)

**Talking Points:**
- "Hello! Today I am demonstrating **Codenixia AI**, an AI-powered business and course automation assistant built for **Codenixia AI**."
- "Educational organizations often lose prospective student inquiries when visitors cannot get immediate answers about courses or when lead follow-ups rely on manual spreadsheets."
- "Codenixia AI solves this end-to-end by combining a Google Gemini course advisor, a validated lead capture pipeline backed by Postgres, automated Resend email notifications, and a password-protected admin dashboard."

---

## Segment 2: Main Website Walkthrough (0:45 – 1:30)

**Action:** Scroll slowly through `http://127.0.0.1:5173/` (also briefly resize or toggle mobile device view in DevTools to show responsive Bootstrap 5 layout).

**Talking Points:**
- Point out the navigation bar, hero section with the full-program snapshot, and the **About Codenixia AI** workflow overview.
- Highlight the **Courses & Services** section showing the verified Codenixia AI programs and dummy demo courses:
  - **Python Programming** – 8 weeks
  - **Web Development** – 10 weeks
  - **Artificial Intelligence & Machine Learning** – 12 weeks
  - **Cloud Computing** – 8 weeks
  - **Dummy Course 1** – 4 weeks (placeholder/demo)
  - **Dummy Course 2** – 6 weeks (placeholder/demo)
- Note that course cards accurately present durations and curriculum highlights without fabricating fees, certifications, or placement guarantees.

---

## Segment 3: AI Chatbot Interaction (1:30 – 2:45)

**Action:** Scroll to **Chat with Codenixia AI** (or click **Ask AI** on the *Artificial Intelligence & Machine Learning* card).

**Test Prompts to Run Live:**
1. Click the quick prompt **"Best for beginners?"** or type:
   `I am new to coding. Should I start with Python Programming or AI & Machine Learning?`
   - Show the loading/typing indicator, assistant response, and timestamp.
2. Send a follow-up in the same session to show conversation context:
   `How many weeks is the Python one, and what topics does it cover?`
   - Show how Codenixia AI retains session context and cites **8 weeks** and verified topics.
3. Test grounding / guardrail refusal:
   `What is the exact tuition fee and do you guarantee job placement?`
   - Point out that Codenixia AI politely refuses to invent unavailable pricing or placement guarantees and directs the visitor to submit the inquiry form.
4. *(Optional resilience demo)* Mention that if `GEMINI_API_KEY` is missing or the API times out, the backend logs the fallback event and responds gracefully with verified catalog details instead of crashing.

---

## Segment 4: Lead Form Submission, Database Storage & Email Notification (2:45 – 4:15)

**Action:** Click **Inquire Now** on the **Web Development** card to auto-select the course and scroll to the **Course Inquiry Form**.

1. **Test Validation First:**
   - Enter an invalid email (`not-an-email`) and short phone (`123`), click **Submit Inquiry**, and show immediate client-side field feedback.
2. **Submit a Valid Lead:**
   - **Full Name:** `Aarav Mehta`
   - **Email Address:** `aarav.mehta@example.org`
   - **Phone Number:** `+1 555-349-8821`
   - **Interested Course:** `Web Development (10 weeks)`
   - **Message:** `I want to learn HTML5, Bootstrap 5, JavaScript, and Python Flask backend development.`
   - Click **Submit Inquiry**.
3. **Show Confirmation & Automation:**
   - Point out the confirmation banner with the generated Reference ID (`#1`).
   - Switch to the admin email inbox (if Resend is configured) and show the email with subject:
     `New Lead Received – Codenixia AI` containing the lead's contact details, course, message, and UTC timestamp.
   - Mention that if email delivery fails or is unconfigured, the lead is **still preserved in Postgres**, a clear warning is returned, and admins can retry delivery later.
4. **Duplicate Protection Check (Optional):**
   - Click Submit again with the same email & course to show the `409` duplicate submission notice.

---

## Segment 5: Admin Login & Dashboard Management (4:15 – 5:30)

**Action:** Switch to Tab 2 (`http://127.0.0.1:5173/admin/login`).

1. Briefly attempt to visit `/admin/dashboard` before logging in (or explain that unauthenticated requests redirect to `/admin/login` and `/admin/api/leads` returns `401`).
2. Log in with the configured `ADMIN_USERNAME` and `ADMIN_PASSWORD`.
3. Walk through the **Admin Dashboard**:
   - **KPI Summary Cards:** Total Leads, Recent Leads (7d), Chat Activity count, and Unsent Email Alerts.
   - **Course-wise Lead Distribution:** Progress bars broken down across all courses.
   - **Search & Filters:** Search for `Aarav`, filter by `Web Development`, and demonstrate sorting (`Newest First`, `Name A–Z`).
   - **Lead Detail Modal:** Click **View** on Aarav Mehta's row to inspect full details, timestamps, and email status.
   - **Retry Email Control:** Point out the **Retry Email** button available for any lead whose notification status is `failed` or `not_configured`.
   - **Recent AI Chat Activity Panel:** Show the live chat questions and assistant replies persisted in the `chat_activity` table.
4. Click **Logout** (POST with CSRF token) and show redirect back to `/admin/login`.

---

## Segment 6: System Architecture & Technology Stack Summary (5:30 – 6:15)

**Action:** Show `docs/architecture.png` in the repository or slides.

**Talking Points:**
- **Frontend:** HTML5, CSS3, Bootstrap 5, and modular vanilla JavaScript (`chatbot.js`) with CSRF header protection.
- **Backend:** Python Flask with modular separation (`config.py`, `database/db.py`, `services/ai_service.py`, `services/email_service.py`, `services/validation.py`, `services/rate_limiter.py`).
- **AI & Persistence:** Official `google-genai` SDK with configurable `GEMINI_MODEL`, SQLAlchemy parameterized queries against Neon Postgres (`leads` & `chat_activity`), and Resend HTTPS API email automation.
- **Security & Deployment:** Environment-based secrets, Werkzeug password hashing, secure HTTPOnly session cookies, sliding-window rate limits, Gunicorn WSGI config, and Render `render.yaml` with **Neon Postgres** (`DATABASE_URL`).
- "Thank you—I'm happy to answer any questions!"
