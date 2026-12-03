"""Integration tests for Flask routes, Gemini chatbot, Resend email automation, and Admin Dashboard."""

from __future__ import annotations

from html import unescape
import urllib.error
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from database.db import get_lead_by_id, query_leads
from tests.conftest import extract_csrf_token


def test_landing_page_and_health(client):
    health = client.get("/health")
    assert health.status_code == 200
    assert health.get_json()["status"] == "ok"
    assert health.get_json()["ai_configured"] is False

    resp = client.get("/")
    assert resp.status_code == 200
    html = unescape(resp.get_data(as_text=True))
    assert "Codenixia AI" in html
    for course in client.get("/api/config").get_json()["courses"]:
        assert str(course["name"]) in html
        assert str(course["duration"]) in html


def test_chatbot_requires_csrf_and_valid_input(client):
    no_csrf = client.post("/api/chat", json={"message": "Hello"})
    assert no_csrf.status_code == 403

    home = client.get("/")
    csrf = extract_csrf_token(home.get_data(as_text=True))

    empty_msg = client.post(
        "/api/chat",
        json={"message": "   "},
        headers={"X-CSRF-Token": csrf},
    )
    assert empty_msg.status_code == 400


def test_chatbot_fallback_when_gemini_key_missing(client):
    home = client.get("/")
    csrf = extract_csrf_token(home.get_data(as_text=True))

    resp = client.post(
        "/api/chat",
        json={"message": "Tell me about Python Programming"},
        headers={"X-CSRF-Token": csrf},
    )
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["ok"] is True
    assert data["used_fallback"] is True
    assert "Python Programming" in data["reply"]
    assert "8 weeks" in data["reply"]


def test_chatbot_fallback_always_useful_and_suggests_coordinator(client):
    csrf = extract_csrf_token(client.get("/").get_data(as_text=True))

    pricing = client.post(
        "/api/chat",
        json={"message": "What is the exact tuition fee for Python Programming?"},
        headers={"X-CSRF-Token": csrf},
    )
    assert pricing.status_code == 200
    pricing_reply = pricing.get_json()["reply"]
    assert pricing_reply.strip()
    assert "don't have" in pricing_reply.lower()
    assert "Likesh" in pricing_reply
    assert "Python Programming" in pricing_reply

    unknown = client.post(
        "/api/chat",
        json={"message": "Do you offer a robotics engineering course?"},
        headers={"X-CSRF-Token": csrf},
    )
    assert unknown.status_code == 200
    unknown_reply = unknown.get_json()["reply"]
    assert unknown_reply.strip()
    assert "don't have" in unknown_reply.lower()
    assert "Likesh" in unknown_reply


def test_chatbot_gemini_integration_and_session_context(make_test_app):
    app = make_test_app(GEMINI_API_KEY="fake-live-key-for-mocked-test", GEMINI_MODEL="gemini-2.5-flash")
    client = app.test_client()

    home = client.get("/")
    csrf = extract_csrf_token(home.get_data(as_text=True))

    mock_models = MagicMock()
    mock_models.generate_content.side_effect = [
        SimpleNamespace(text="Python Programming is an 8-week foundational course."),
        SimpleNamespace(text="Yes, it prepares you well before taking our 12-week AI & ML program."),
    ]
    mock_client = MagicMock(models=mock_models)

    with patch("services.ai_service.genai.Client", return_value=mock_client):
        r1 = client.post(
            "/api/chat",
            json={"message": "Tell me about Python Programming"},
            headers={"X-CSRF-Token": csrf},
        )
        assert r1.status_code == 200
        d1 = r1.get_json()
        assert d1["used_fallback"] is False
        assert "8-week foundational course" in d1["reply"]

        r2 = client.post(
            "/api/chat",
            json={"message": "Does it help before AI & ML?"},
            headers={"X-CSRF-Token": csrf},
        )
        assert r2.status_code == 200
        d2 = r2.get_json()
        assert d2["used_fallback"] is False
        assert "12-week AI & ML program" in d2["reply"]

    # Second call should include prior user & model turns in contents
    second_call_kwargs = mock_models.generate_content.call_args_list[1].kwargs
    assert len(second_call_kwargs["contents"]) == 3
    assert second_call_kwargs["model"] == "gemini-2.5-flash"

    # Reset clears session history
    reset_resp = client.post("/api/chat/reset", headers={"X-CSRF-Token": csrf})
    assert reset_resp.status_code == 200


def test_chatbot_handles_gemini_exception_gracefully(make_test_app):
    app = make_test_app(GEMINI_API_KEY="fake-live-key-for-mocked-test")
    client = app.test_client()
    csrf = extract_csrf_token(client.get("/").get_data(as_text=True))

    with patch("services.ai_service.genai.Client", side_effect=TimeoutError("Timed out")):
        resp = client.post(
            "/api/chat",
            json={"message": "How long is Web Development?"},
            headers={"X-CSRF-Token": csrf},
        )
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["ok"] is True
    assert data["used_fallback"] is True
    assert "Web Development" in data["reply"]


def test_lead_submission_unconfigured_email_keeps_lead_and_warns(app, client):
    csrf = extract_csrf_token(client.get("/").get_data(as_text=True))

    payload = {
        "full_name": "Maya Lin",
        "email": "maya@test.org",
        "phone": "+1 555-808-1234",
        "interested_course": "Python Programming",
        "message": "Excited to start learning Python fundamentals.",
    }
    resp = client.post("/api/leads", json=payload, headers={"X-CSRF-Token": csrf})
    assert resp.status_code == 201
    data = resp.get_json()
    assert data["ok"] is True
    assert data["email_sent"] is False
    assert data["email_status"] == "not_configured"
    assert data["notification_warning"]

    lead = get_lead_by_id(app.config["APP_CONFIG"].database_url, data["lead_id"])
    assert lead is not None
    assert lead["full_name"] == "Maya Lin"

    # Duplicate submission protection
    dup = client.post("/api/leads", json=payload, headers={"X-CSRF-Token": csrf})
    assert dup.status_code == 409


def test_lead_submission_email_success_and_failure_resilience(make_test_app):
    app = make_test_app(
        RESEND_API_KEY="re_test_key",
        SENDER_EMAIL="noreply@technova.test",
        ADMIN_EMAIL="admissions@technova.test",
    )
    client = app.test_client()
    csrf = extract_csrf_token(client.get("/").get_data(as_text=True))

    # Case 1: Resend API delivers successfully
    with patch(
        "services.email_service._post_resend",
        return_value={"id": "email_123"},
    ) as post_resend:
        r1 = client.post(
            "/api/leads",
            json={
                "full_name": "Sam Patel",
                "email": "sam@test.org",
                "phone": "555-222-3344",
                "interested_course": "Web Development",
                "message": "Interested in building full-stack Flask apps.",
            },
            headers={"X-CSRF-Token": csrf},
        )
    assert r1.status_code == 201
    d1 = r1.get_json()
    assert d1["email_sent"] is True
    assert d1["email_status"] == "sent"
    post_resend.assert_called_once()
    payload = post_resend.call_args.args[0]
    assert payload["from"] == "noreply@technova.test"
    assert payload["to"] == ["admissions@technova.test"]
    assert payload["reply_to"] == "sam@test.org"
    assert "Sam Patel" in payload["text"]

    # Case 2: API fails, lead must still remain stored in Neon
    with patch(
        "services.email_service._post_resend",
        side_effect=urllib.error.URLError("Resend auth failed"),
    ):
        r2 = client.post(
            "/api/leads",
            json={
                "full_name": "Elena Gomez",
                "email": "elena@test.org",
                "phone": "555-999-0011",
                "interested_course": "Cloud Computing",
                "message": "Looking for cloud deployment fundamentals.",
            },
            headers={"X-CSRF-Token": csrf},
        )
    assert r2.status_code == 201
    d2 = r2.get_json()
    assert d2["ok"] is True
    assert d2["email_sent"] is False
    assert d2["email_status"] == "failed"
    stored = get_lead_by_id(app.config["APP_CONFIG"].database_url, d2["lead_id"])
    assert stored is not None
    assert stored["email_status"] == "failed"
    assert "Resend auth failed" in (stored["email_error"] or "")


def test_admin_auth_dashboard_filters_and_retry_email(make_test_app):
    app = make_test_app(
        RESEND_API_KEY="re_test_key",
        SENDER_EMAIL="noreply@technova.test",
        ADMIN_EMAIL="admissions@technova.test",
    )
    client = app.test_client()

    # Unauthenticated access blocked
    assert client.get("/admin/dashboard").status_code == 302
    assert client.get("/admin/api/leads").status_code == 401
    assert client.get("/admin/api/leads/1").status_code == 401
    assert client.post("/admin/leads/1/retry-email").status_code == 302
    assert client.post("/admin/leads/1/retry-email", json={}).status_code == 401

    # Submit two leads (one fails Resend delivery so we can test retry)
    home_csrf = extract_csrf_token(client.get("/").get_data(as_text=True))
    with patch(
        "services.email_service._post_resend",
        side_effect=urllib.error.URLError("Temporary outage"),
    ):
        client.post(
            "/api/leads",
            json={
                "full_name": "Carlos Mendez",
                "email": "carlos@test.org",
                "phone": "555-444-5566",
                "interested_course": "Python Programming",
                "message": "Want to learn Python automation.",
            },
            headers={"X-CSRF-Token": home_csrf},
        )

    with patch("services.email_service._post_resend", return_value={"id": "email_abc"}):
        client.post(
            "/api/leads",
            json={
                "full_name": "Nora Chen",
                "email": "nora@test.org",
                "phone": "555-666-7788",
                "interested_course": "Artificial Intelligence & Machine Learning",
                "message": "Interested in ML foundations.",
            },
            headers={"X-CSRF-Token": home_csrf},
        )

    # Wrong login rejected
    login_page = client.get("/admin/login")
    login_csrf = extract_csrf_token(login_page.get_data(as_text=True))
    bad_login = client.post(
        "/admin/login",
        data={"csrf_token": login_csrf, "username": "admin", "password": "wrong"},
    )
    assert bad_login.status_code == 401

    # Correct login succeeds
    good_login = client.post(
        "/admin/login",
        data={
            "csrf_token": login_csrf,
            "username": "admin",
            "password": "StrongTestPassword!123",
        },
        follow_redirects=True,
    )
    assert good_login.status_code == 200
    dash_html = good_login.get_data(as_text=True)
    assert "Carlos Mendez" in dash_html
    assert "Nora Chen" in dash_html

    # Search and course filter
    filtered = client.get(
        "/admin/dashboard?q=Nora&course=Artificial+Intelligence+%26+Machine+Learning"
    )
    filtered_html = filtered.get_data(as_text=True)
    assert "Nora Chen" in filtered_html
    assert "Carlos Mendez" not in filtered_html

    # Retry failed email for Carlos
    leads = query_leads(app.config["APP_CONFIG"].database_url, search="Carlos")
    carlos_id = leads[0]["id"]
    dash_csrf = extract_csrf_token(dash_html)
    with patch("services.email_service._post_resend", return_value={"id": "email_retry"}):
        retry_resp = client.post(
            f"/admin/leads/{carlos_id}/retry-email",
            headers={"X-CSRF-Token": dash_csrf, "X-Requested-With": "fetch"},
        )
    assert retry_resp.status_code == 200
    assert retry_resp.get_json()["email_status"] == "sent"

    # Logout blocks further access
    logout_resp = client.post(
        "/admin/logout",
        data={"csrf_token": dash_csrf},
        follow_redirects=False,
    )
    assert logout_resp.status_code == 302
    assert client.get("/admin/dashboard").status_code == 302


def test_lead_validation_endpoint_and_rate_limit(make_test_app):
    app = make_test_app(LEAD_RATE_LIMIT_MAX="2")
    client = app.test_client()
    csrf = extract_csrf_token(client.get("/").get_data(as_text=True))

    bad_resp = client.post(
        "/api/leads",
        json={
            "full_name": "",
            "email": "bad",
            "phone": "12",
            "interested_course": "Invalid",
            "message": "no",
        },
        headers={"X-CSRF-Token": csrf},
    )
    assert bad_resp.status_code == 400
    assert set(bad_resp.get_json()["errors"].keys()) == {
        "full_name",
        "email",
        "phone",
        "interested_course",
        "message",
    }

    # First two attempts consume the quota, third hits 429
    client.post(
        "/api/leads",
        json={
            "full_name": "Valid User",
            "email": "valid1@test.org",
            "phone": "555-111-2222",
            "interested_course": "Python Programming",
            "message": "Interested in Python.",
        },
        headers={"X-CSRF-Token": csrf},
    )
    limited = client.post(
        "/api/leads",
        json={
            "full_name": "Valid User Two",
            "email": "valid2@test.org",
            "phone": "555-111-3333",
            "interested_course": "Cloud Computing",
            "message": "Interested in Cloud.",
        },
        headers={"X-CSRF-Token": csrf},
    )
    assert limited.status_code == 429


def test_cross_origin_cors_and_cookie_settings(make_test_app):
    app = make_test_app(
        FRONTEND_ORIGINS="https://bizassist-ai-frontend.onrender.com",
        CROSS_SITE_COOKIES="true",
    )
    client = app.test_client()
    resp = client.get(
        "/api/config",
        headers={"Origin": "https://bizassist-ai-frontend.onrender.com"},
    )
    assert resp.status_code == 200
    assert (
        resp.headers["Access-Control-Allow-Origin"]
        == "https://bizassist-ai-frontend.onrender.com"
    )
    assert resp.headers["Access-Control-Allow-Credentials"] == "true"
    cookie = resp.headers.get("Set-Cookie") or ""
    assert "SameSite=None" in cookie
    assert "Secure" in cookie

    nav = client.get("/")
    assert nav.status_code == 302
    assert nav.headers["Location"].startswith("https://bizassist-ai-frontend.onrender.com/")


def test_database_url_is_required():
    from app import create_app
    from config import AppConfig
    import pytest

    cfg = AppConfig.from_env({"DATABASE_URL": "", "DATABASE_URL_UNPOOLED": ""})
    assert cfg.database_target == ""
    with pytest.raises(RuntimeError, match="DATABASE_URL is required"):
        create_app(cfg)



def test_admin_login_unconfigured_returns_503(make_test_app):
    app = make_test_app(ADMIN_PASSWORD="", ADMIN_PASSWORD_HASH="")
    client = app.test_client()
    login_csrf = extract_csrf_token(client.get("/admin/login").get_data(as_text=True))
    resp = client.post(
        "/admin/login",
        data={"csrf_token": login_csrf, "username": "admin", "password": "any"},
    )
    assert resp.status_code == 503
    assert "not configured" in resp.get_data(as_text=True)
