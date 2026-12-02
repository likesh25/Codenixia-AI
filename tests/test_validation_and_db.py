"""Unit tests for input validation, database persistence, and email formatting."""

from __future__ import annotations

from pathlib import Path

from config import COURSE_NAMES, AppConfig
from database.db import (
    create_lead,
    find_recent_duplicate_lead,
    get_dashboard_metrics,
    init_db,
    log_chat_activity,
    query_leads,
    update_lead_email_status,
)
from services.email_service import build_lead_notification_email
from services.validation import validate_chat_message, validate_lead_payload


def test_validate_chat_message():
    msg, err = validate_chat_message("   ")
    assert err is not None
    assert msg == ""

    msg, err = validate_chat_message("a")
    assert err is not None

    msg, err = validate_chat_message("  Tell me about Python Programming \x00 ")
    assert err is None
    assert msg == "Tell me about Python Programming"


def test_validate_lead_payload_rejects_invalid_fields():
    cleaned, errors = validate_lead_payload(
        {
            "full_name": "A",
            "email": "not-an-email",
            "phone": "123",
            "interested_course": "Unknown Course",
            "message": "hi",
        },
        COURSE_NAMES,
    )
    assert set(errors.keys()) == {
        "full_name",
        "email",
        "phone",
        "interested_course",
        "message",
    }
    assert cleaned["email"] == "not-an-email"


def test_validate_lead_payload_accepts_valid_input():
    cleaned, errors = validate_lead_payload(
        {
            "full_name": "  Priya Sharma ",
            "email": "PRIYA@Example.org",
            "phone": "+1 (555) 234-5678",
            "interested_course": "Artificial Intelligence & Machine Learning",
            "message": "Looking to transition from analytics into applied AI engineering.",
        },
        COURSE_NAMES,
    )
    assert errors == {}
    assert cleaned["full_name"] == "Priya Sharma"
    assert cleaned["email"] == "priya@example.org"


def test_sqlite_persistence_across_reinit(tmp_path: Path):
    db_path = tmp_path / "nested" / "persist.db"
    init_db(db_path)

    lead = create_lead(
        db_path,
        full_name="Alex Rivera",
        email="alex@example.org",
        phone="+1 555-390-1122",
        interested_course="Cloud Computing",
        message="Interested in the 8-week Cloud Computing program.",
    )
    assert lead["id"] == 1
    assert lead["email_status"] == "pending"

    update_lead_email_status(
        db_path,
        lead["id"],
        email_status="sent",
        email_error=None,
        email_sent_at="2026-12-02T00:00:00Z",
    )

    # Re-initializing DB should preserve existing rows
    init_db(db_path)
    rows = query_leads(db_path, search="Alex")
    assert len(rows) == 1
    assert rows[0]["email_status"] == "sent"

    dup = find_recent_duplicate_lead(db_path, "ALEX@example.org", "Cloud Computing")
    assert dup is not None
    assert dup["id"] == lead["id"]

    log_chat_activity(
        db_path,
        session_id="sess-1",
        user_message="How long is Cloud Computing?",
        assistant_response="Cloud Computing is 8 weeks.",
        status="success",
    )
    metrics = get_dashboard_metrics(db_path, COURSE_NAMES)
    assert metrics["total_leads"] == 1
    assert metrics["total_chats_count"] == 1


def test_build_lead_notification_email_contents():
    cfg = AppConfig.from_env(
        {
            "SMTP_HOST": "smtp.test.local",
            "SMTP_USERNAME": "mailer@technova.test",
            "SMTP_PASSWORD": "secret",
            "SENDER_EMAIL": "noreply@technova.test",
            "ADMIN_EMAIL": "admissions@technova.test",
        }
    )
    msg = build_lead_notification_email(
        {
            "full_name": "Jordan Lee",
            "email": "jordan@test.org",
            "phone": "555-777-8899",
            "interested_course": "Web Development",
            "message": "I want to learn Flask and Bootstrap.",
            "created_at": "2026-12-02T00:15:00Z",
        },
        cfg,
    )
    assert msg["Subject"] == "New Lead Received – TechNova Academy"
    assert msg["From"] == "noreply@technova.test"
    assert msg["To"] == "admissions@technova.test"
    body = msg.get_content()
    assert "Jordan Lee" in body
    assert "Web Development" in body
    assert "555-777-8899" in body
