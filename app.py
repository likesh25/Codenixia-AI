"""Flask application entrypoint and route definitions for Codenixia AI."""

from __future__ import annotations

import hmac
import logging
import re
import secrets
import uuid
from datetime import timedelta
from functools import wraps
from pathlib import Path
from typing import Any, Callable, Dict, TypeVar

from flask import (
    Flask,
    flash,
    jsonify,
    redirect,
    render_template,
    request,
    session,
    url_for,
)
from flask_cors import CORS
from sqlalchemy.exc import IntegrityError
from werkzeug.middleware.proxy_fix import ProxyFix
from werkzeug.security import check_password_hash

from config import AppConfig
from database.db import (
    check_database,
    create_course,
    create_lead,
    delete_course,
    find_recent_duplicate_lead,
    get_dashboard_metrics,
    get_lead_by_id,
    init_db,
    list_course_names,
    list_courses,
    log_chat_activity,
    query_leads,
    update_course,
    update_lead_email_status,
    utc_now_iso,
)
from services.ai_service import (
    MAX_HISTORY_MESSAGES,
    check_gemini_connection,
    generate_chat_reply,
    get_server_network_info,
    is_ai_configured,
)
from services.email_service import send_lead_notification
from services.rate_limiter import SlidingWindowRateLimiter
from services.validation import validate_chat_message, validate_lead_payload

F = TypeVar("F", bound=Callable[..., Any])

BRAND_NAME = "Codenixia AI"
PRODUCT_NAME = "Codenixia AI"

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


def _parse_bool_value(value: Any, default: bool = False) -> bool:
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return bool(value)
    return str(value).strip().lower() in {"1", "true", "yes", "on"}


def _client_ip() -> str:
    forwarded = request.headers.get("X-Forwarded-For", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.remote_addr or "unknown"


def create_app(config: AppConfig | None = None) -> Flask:
    """Create and configure the Codenixia AI Flask application."""
    app_config = config or AppConfig.from_env()
    if not app_config.database_url:
        raise RuntimeError(
            "DATABASE_URL is required. Set it to your Neon Postgres connection "
            "string; SQLite is no longer supported."
        )

    logger.info(
        "Gemini AI configured: %s (model=%s)",
        is_ai_configured(app_config),
        app_config.gemini_model,
    )

    app = Flask(__name__)
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)  # type: ignore[method-assign]
    app.config["SECRET_KEY"] = app_config.secret_key
    app.config["SESSION_COOKIE_HTTPONLY"] = True
    app.config["SESSION_COOKIE_SAMESITE"] = "None" if app_config.cross_site_cookies else "Lax"
    if app_config.cross_site_cookies:
        # SameSite=None cookies are only accepted by browsers when marked Secure.
        app.config["SESSION_COOKIE_SECURE"] = True
    else:
        app.config["SESSION_COOKIE_SECURE"] = app_config.session_cookie_secure
    app.config["PERMANENT_SESSION_LIFETIME"] = timedelta(hours=8)
    app.config["APP_CONFIG"] = app_config

    if app_config.frontend_origins:
        CORS(
            app,
            resources={r"/*": {"origins": app_config.frontend_origins}},
            supports_credentials=True,
            allow_headers=["Content-Type", "X-CSRF-Token", "X-Requested-With", "Accept"],
            methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
            max_age=600,
        )

        frontend_base = app_config.frontend_origins[0]
        spa_paths = {"/", "/chat", "/admin", "/admin/login", "/admin/dashboard"}

        @app.before_request
        def redirect_browser_navigation_to_frontend():
            if request.method == "GET" and request.path in spa_paths:
                target = f"{frontend_base}{request.full_path.rstrip('?')}"
                return redirect(target, code=302)

    if app_config.secret_key_is_ephemeral:
        logger.warning(
            "SECRET_KEY is not set; using an ephemeral runtime key. "
            "Set SECRET_KEY in environment variables for production."
        )

    init_db(app_config.database_target, schema_target=app_config.schema_target)
    rate_limiter = SlidingWindowRateLimiter()
    app.extensions["rate_limiter"] = rate_limiter

    spa_assets_dir = Path(app.static_folder or "static") / "app" / "assets"
    spa_built = (spa_assets_dir / "app.js").is_file() and (
        spa_assets_dir / "app.css"
    ).is_file()

    def get_csrf_token() -> str:
        token = session.get("csrf_token")
        if not token:
            token = secrets.token_urlsafe(32)
            session["csrf_token"] = token
        return str(token)

    def verify_csrf() -> bool:
        expected = session.get("csrf_token")
        if not expected:
            return False
        provided = request.headers.get("X-CSRF-Token") or request.form.get("csrf_token")
        if not provided and request.is_json:
            body = request.get_json(silent=True) or {}
            if isinstance(body, dict):
                provided = body.get("csrf_token")
        if not isinstance(provided, str) or not provided:
            return False
        return hmac.compare_digest(expected, provided)

    def admin_state() -> Dict[str, Any]:
        authenticated = bool(session.get("admin_authenticated"))
        return {
            "authenticated": authenticated,
            "username": session.get("admin_username") if authenticated else None,
            "configured": app_config.admin_configured,
        }

    def build_bootstrap(page: str, **extra: Any) -> Dict[str, Any]:
        payload: Dict[str, Any] = {
            "page": page,
            "csrf_token": get_csrf_token(),
            "brand_name": BRAND_NAME,
            "product_name": PRODUCT_NAME,
            "courses": list_courses(app_config.database_target),
            "admin": admin_state(),
        }
        payload.update(extra)
        return payload

    def render_spa(page: str, **extra: Any):
        return render_template(
            "spa.html",
            bootstrap=build_bootstrap(page, **extra),
            spa_built=spa_built,
            **extra,
        )

    def authenticate_admin(username: str, password: str) -> bool:
        if not app_config.admin_configured:
            return False
        valid_user = hmac.compare_digest(username, app_config.admin_username)
        valid_pass = bool(password) and check_password_hash(
            app_config.admin_password_hash, password
        )
        return bool(valid_user and valid_pass)

    def start_admin_session(username: str) -> str:
        session.clear()
        session["admin_authenticated"] = True
        session["admin_username"] = username
        session.permanent = True
        return get_csrf_token()

    def dashboard_payload(search: str, course: str, email_status: str, sort: str) -> Dict[str, Any]:
        leads = query_leads(
            app_config.database_target,
            search=search,
            course=course,
            email_status=email_status,
            sort=sort,
        )
        metrics = get_dashboard_metrics(app_config.database_target, list_course_names(app_config.database_target))
        return {
            "leads": leads,
            "metrics": metrics,
            "filters": {
                "q": search,
                "course": course,
                "email_status": email_status,
                "sort": sort,
            },
            "email_configured": app_config.email_configured,
            "admin_username": session.get("admin_username", app_config.admin_username),
        }

    @app.context_processor
    def inject_globals() -> Dict[str, Any]:
        return {
            "csrf_token": get_csrf_token(),
            "courses": list_courses(app_config.database_target),
            "course_names": list_course_names(app_config.database_target),
            "brand_name": BRAND_NAME,
            "product_name": PRODUCT_NAME,
        }

    @app.after_request
    def apply_security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        return response

    def admin_required(view: F) -> F:
        @wraps(view)
        def wrapped(*args: Any, **kwargs: Any):
            if not session.get("admin_authenticated"):
                if (
                    request.path.startswith("/admin/api/")
                    or request.path.startswith("/api/admin/")
                    or request.is_json
                ):
                    return jsonify({"ok": False, "message": "Authentication required."}), 401
                return redirect(url_for("admin_login", next=request.path))
            return view(*args, **kwargs)

        return wrapped  # type: ignore[return-value]

    @app.get("/")
    def index():
        return render_spa("landing")

    @app.get("/chat", strict_slashes=False)
    def chat_page():
        """Serve the standalone Codenixia chat workspace."""
        return render_spa("landing")

    @app.get("/api/config")
    def api_config():
        """Public bootstrap data used by the React client in development and SPA mode."""
        return jsonify(
            {
                "ok": True,
                "csrf_token": get_csrf_token(),
                "brand_name": BRAND_NAME,
                "product_name": PRODUCT_NAME,
                "courses": list_courses(app_config.database_target),
                "admin": admin_state(),
            }
        ), 200

    @app.get("/health")
    def health():
        try:
            check_database(app_config.database_target)
            return (
                jsonify(
                    {
                        "status": "ok",
                        "database": "connected",
                        "ai_configured": is_ai_configured(app_config),
                    }
                ),
                200,
            )
        except Exception:  # noqa: BLE001
            return jsonify({"status": "error", "database": "unavailable"}), 500

    @app.post("/api/chat")
    def api_chat():
        if not verify_csrf():
            return jsonify({"ok": False, "message": "Invalid or expired security token. Please refresh the page."}), 403

        if not rate_limiter.is_allowed(
            f"chat:{_client_ip()}",
            app_config.chat_rate_limit_max,
            app_config.chat_rate_limit_window_seconds,
        ):
            return jsonify({"ok": False, "message": "You are sending messages too quickly. Please wait a moment and try again."}), 429

        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            return jsonify({"ok": False, "message": "Invalid JSON request body."}), 400

        user_message, validation_error = validate_chat_message(payload.get("message"))
        if validation_error:
            return jsonify({"ok": False, "message": validation_error}), 400

        chat_session_id = session.get("chat_session_id")
        if not chat_session_id:
            chat_session_id = str(uuid.uuid4())
            session["chat_session_id"] = chat_session_id

        history = list(session.get("chat_history") or [])
        result = generate_chat_reply(
            user_message=user_message,
            history=history,
            config=app_config,
            courses=list_courses(app_config.database_target),
        )

        history.append({"role": "user", "text": user_message})
        history.append({"role": "model", "text": result.reply})
        session["chat_history"] = history[-MAX_HISTORY_MESSAGES:]

        log_chat_activity(
            app_config.database_target,
            session_id=chat_session_id,
            user_message=user_message,
            assistant_response=result.reply,
            status="fallback" if result.used_fallback else "success",
        )

        return jsonify(
            {
                "ok": True,
                "reply": result.reply,
                "used_fallback": result.used_fallback,
                "timestamp": utc_now_iso(),
            }
        ), 200

    @app.post("/api/chat/reset")
    def api_chat_reset():
        if not verify_csrf():
            return jsonify({"ok": False, "message": "Invalid or expired security token."}), 403
        session["chat_history"] = []
        session["chat_session_id"] = str(uuid.uuid4())
        return jsonify({"ok": True, "message": "Conversation reset."}), 200

    @app.post("/api/leads")
    def api_leads():
        if not verify_csrf():
            return jsonify({"ok": False, "message": "Invalid or expired security token. Please refresh the page."}), 403

        if not rate_limiter.is_allowed(
            f"lead:{_client_ip()}",
            app_config.lead_rate_limit_max,
            app_config.lead_rate_limit_window_seconds,
        ):
            return jsonify({"ok": False, "message": "Too many inquiries submitted recently. Please try again shortly."}), 429

        raw_payload = request.get_json(silent=True) if request.is_json else request.form.to_dict()
        if not isinstance(raw_payload, dict):
            return jsonify({"ok": False, "message": "Invalid lead submission payload."}), 400

        cleaned, errors = validate_lead_payload(raw_payload, list_course_names(app_config.database_target))
        if errors:
            return jsonify(
                {
                    "ok": False,
                    "message": "Please correct the highlighted fields and try again.",
                    "errors": errors,
                }
            ), 400

        duplicate = find_recent_duplicate_lead(
            app_config.database_target,
            cleaned["email"],
            cleaned["interested_course"],
            window_minutes=15,
        )
        if duplicate:
            return jsonify(
                {
                    "ok": False,
                    "message": (
                        "An inquiry for this course with your email address was already "
                        "submitted recently. Our team has saved your details."
                    ),
                }
            ), 409

        lead = create_lead(
            app_config.database_target,
            full_name=cleaned["full_name"],
            email=cleaned["email"],
            phone=cleaned["phone"],
            interested_course=cleaned["interested_course"],
            message=cleaned["message"],
        )

        email_result = send_lead_notification(lead, app_config)
        update_lead_email_status(
            app_config.database_target,
            int(lead["id"]),
            email_status=email_result.status,
            email_error=email_result.error,
            email_sent_at=email_result.sent_at,
        )

        return jsonify(
            {
                "ok": True,
                "lead_id": lead["id"],
                "email_sent": email_result.sent,
                "email_status": email_result.status,
                "notification_warning": None if email_result.sent else email_result.message,
                "message": (
                    "Thank you! Your inquiry has been saved and our admissions team has been notified."
                    if email_result.sent
                    else "Thank you! Your inquiry has been saved successfully."
                ),
            }
        ), 201

    @app.route("/admin/login", methods=["GET", "POST"])
    def admin_login():
        if session.get("admin_authenticated"):
            return redirect(url_for("admin_dashboard"))

        error_message = None
        status_code = 200
        if request.method == "POST":
            if not verify_csrf():
                error_message = "Invalid or expired security token. Please try again."
                status_code = 403
            elif not rate_limiter.is_allowed(f"login:{_client_ip()}", 10, 300):
                error_message = "Too many login attempts. Please wait a few minutes before retrying."
                status_code = 429
            elif not app_config.admin_configured:
                error_message = (
                    "Admin credentials are not configured. Set ADMIN_PASSWORD or "
                    "ADMIN_PASSWORD_HASH in the environment."
                )
                status_code = 503
            else:
                username = (request.form.get("username") or "").strip()
                password = request.form.get("password") or ""
                if authenticate_admin(username, password):
                    start_admin_session(app_config.admin_username)
                    return redirect(url_for("admin_dashboard"))
                error_message = "Invalid username or password."
                status_code = 401

        return (
            render_spa(
                "login",
                login_error=error_message,
                admin_configured=app_config.admin_configured,
            ),
            status_code,
        )

    @app.get("/api/admin/session")
    def api_admin_session():
        """Return the current admin session state for the SPA client."""
        return jsonify(
            {
                "ok": True,
                "authenticated": bool(session.get("admin_authenticated")),
                "admin": admin_state(),
                "csrf_token": get_csrf_token(),
            }
        ), 200

    def _clean_course_payload(raw_payload: Dict[str, Any]) -> tuple[Dict[str, Any], str | None]:
        """Validate admin course create/update payloads."""
        name = str(raw_payload.get("name") or "").strip()
        duration = str(raw_payload.get("duration") or "").strip()
        level = str(raw_payload.get("level") or "").strip()
        summary = str(raw_payload.get("summary") or "").strip()
        if not name:
            return {}, "Course name is required."
        if not duration:
            return {}, "Course duration is required."
        if not level:
            return {}, "Course level is required."
        if not summary:
            return {}, "Course summary is required."

        raw_highlights = raw_payload.get("highlights") or []
        if isinstance(raw_highlights, str):
            highlights = [item.strip() for item in re.split(r"[,\n]", raw_highlights) if item.strip()]
        elif isinstance(raw_highlights, list):
            highlights = [str(item).strip() for item in raw_highlights if str(item).strip()]
        else:
            return {}, "Course highlights must be a list or comma-separated string."

        try:
            sort_order = int(raw_payload.get("sort_order") or 0)
        except (TypeError, ValueError):
            return {}, "Sort order must be an integer."

        values = {
            "name": name[:200],
            "duration": duration[:100],
            "level": level[:100],
            "summary": summary[:2000],
            "highlights": highlights,
            "is_active": _parse_bool_value(raw_payload.get("is_active"), True),
            "sort_order": sort_order,
        }
        return values, None

    @app.get("/api/admin/courses")
    @admin_required
    def api_admin_courses():
        return jsonify({"ok": True, "courses": list_courses(app_config.database_target, active_only=False)}), 200

    @app.post("/api/admin/courses")
    @admin_required
    def api_admin_create_course():
        if not verify_csrf():
            return jsonify({"ok": False, "message": "Invalid security token."}), 403
        raw_payload = request.get_json(silent=True)
        if not isinstance(raw_payload, dict):
            return jsonify({"ok": False, "message": "Invalid course payload."}), 400
        values, error = _clean_course_payload(raw_payload)
        if error:
            return jsonify({"ok": False, "message": error}), 400
        try:
            course = create_course(app_config.database_target, **values)
        except IntegrityError:
            return jsonify({"ok": False, "message": "A course with this name already exists."}), 409
        return jsonify({"ok": True, "course": course}), 201

    @app.route("/api/admin/courses/<int:course_id>", methods=["PUT", "PATCH", "POST"])
    @admin_required
    def api_admin_update_course(course_id: int):
        if not verify_csrf():
            return jsonify({"ok": False, "message": "Invalid security token."}), 403
        raw_payload = request.get_json(silent=True)
        if not isinstance(raw_payload, dict):
            return jsonify({"ok": False, "message": "Invalid course payload."}), 400
        values, error = _clean_course_payload(raw_payload)
        if error:
            return jsonify({"ok": False, "message": error}), 400
        try:
            course = update_course(app_config.database_target, course_id, **values)
        except IntegrityError:
            return jsonify({"ok": False, "message": "A course with this name already exists."}), 409
        if course is None:
            return jsonify({"ok": False, "message": "Course not found."}), 404
        return jsonify({"ok": True, "course": course}), 200

    @app.delete("/api/admin/courses/<int:course_id>")
    @admin_required
    def api_admin_delete_course(course_id: int):
        if not verify_csrf():
            return jsonify({"ok": False, "message": "Invalid security token."}), 403
        deleted = delete_course(app_config.database_target, course_id)
        if not deleted:
            return jsonify({"ok": False, "message": "Course not found."}), 404
        return jsonify({"ok": True, "message": "Course deleted."}), 200

    @app.post("/api/admin/login")
    def api_admin_login():
        if not verify_csrf():
            return jsonify(
                {"ok": False, "message": "Invalid or expired security token. Please refresh and retry."}
            ), 403

        if not rate_limiter.is_allowed(f"login:{_client_ip()}", 10, 300):
            return jsonify(
                {"ok": False, "message": "Too many login attempts. Please wait a few minutes before retrying."}
            ), 429

        if not app_config.admin_configured:
            return jsonify(
                {
                    "ok": False,
                    "message": (
                        "Admin credentials are not configured. Set ADMIN_PASSWORD or "
                        "ADMIN_PASSWORD_HASH in the environment."
                    ),
                }
            ), 503

        payload = request.get_json(silent=True) or {}
        if not isinstance(payload, dict):
            return jsonify({"ok": False, "message": "Invalid JSON request body."}), 400

        username = str(payload.get("username") or "").strip()
        password = str(payload.get("password") or "")
        if not authenticate_admin(username, password):
            return jsonify({"ok": False, "message": "Invalid username or password."}), 401

        csrf_token = start_admin_session(app_config.admin_username)
        return jsonify(
            {
                "ok": True,
                "admin": admin_state(),
                "csrf_token": csrf_token,
                "redirect": url_for("admin_dashboard"),
            }
        ), 200

    @app.post("/admin/logout")
    @admin_required
    def admin_logout():
        if not verify_csrf():
            return jsonify({"ok": False, "message": "Invalid security token."}), 403
        session.clear()
        if request.is_json or request.headers.get("X-Requested-With") == "fetch":
            return jsonify(
                {
                    "ok": True,
                    "message": "You have been signed out securely.",
                    "csrf_token": get_csrf_token(),
                }
            ), 200
        flash("You have been signed out securely.", "info")
        return redirect(url_for("admin_login"))

    @app.get("/admin")
    @app.get("/admin/dashboard")
    @admin_required
    def admin_dashboard():
        search = (request.args.get("q") or "").strip()
        course = (request.args.get("course") or "all").strip()
        email_status = (request.args.get("email_status") or "all").strip()
        sort = (request.args.get("sort") or "newest").strip()
        data = dashboard_payload(search, course, email_status, sort)
        return render_spa("dashboard", dashboard=data)

    @app.get("/api/admin/dashboard")
    @admin_required
    def api_admin_dashboard():
        search = (request.args.get("q") or "").strip()
        course = (request.args.get("course") or "all").strip()
        email_status = (request.args.get("email_status") or "all").strip()
        sort = (request.args.get("sort") or "newest").strip()
        data = dashboard_payload(search, course, email_status, sort)
        return jsonify({"ok": True, **data}), 200

    @app.get("/api/admin/ai/status")
    @admin_required
    def api_admin_ai_status():
        """Run a small live Gemini check and return the exact error for troubleshooting."""
        return (
            jsonify(
                {
                    "ok": True,
                    "ai": check_gemini_connection(app_config),
                    "server_network": get_server_network_info(),
                }
            ),
            200,
        )

    @app.get("/admin/api/leads")
    @admin_required
    def admin_api_leads():
        leads = query_leads(
            app_config.database_target,
            search=(request.args.get("q") or "").strip(),
            course=(request.args.get("course") or "all").strip(),
            email_status=(request.args.get("email_status") or "all").strip(),
            sort=(request.args.get("sort") or "newest").strip(),
        )
        return jsonify({"ok": True, "count": len(leads), "leads": leads}), 200

    @app.get("/admin/api/leads/<int:lead_id>")
    @admin_required
    def admin_api_lead_detail(lead_id: int):
        lead = get_lead_by_id(app_config.database_target, lead_id)
        if not lead:
            return jsonify({"ok": False, "message": "Lead not found."}), 404
        return jsonify({"ok": True, "lead": lead}), 200

    @app.post("/admin/leads/<int:lead_id>/retry-email")
    @admin_required
    def admin_retry_email(lead_id: int):
        if not verify_csrf():
            return jsonify({"ok": False, "message": "Invalid security token."}), 403

        lead = get_lead_by_id(app_config.database_target, lead_id)
        if not lead:
            return jsonify({"ok": False, "message": "Lead not found."}), 404

        email_result = send_lead_notification(lead, app_config)
        updated = update_lead_email_status(
            app_config.database_target,
            lead_id,
            email_status=email_result.status,
            email_error=email_result.error,
            email_sent_at=email_result.sent_at,
        )

        if request.is_json or request.headers.get("X-Requested-With") == "fetch":
            return jsonify(
                {
                    "ok": email_result.sent,
                    "email_status": email_result.status,
                    "message": email_result.message,
                    "lead": updated,
                }
            ), (200 if email_result.sent else 502 if email_result.status == "failed" else 400)

        flash(email_result.message, "success" if email_result.sent else "warning")
        return redirect(url_for("admin_dashboard"))

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
