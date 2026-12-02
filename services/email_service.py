"""Resend HTTP API email automation for Codenixia AI lead notifications."""

from __future__ import annotations

import json
import logging
import urllib.error
import urllib.request
from dataclasses import dataclass
from email.message import EmailMessage
from typing import Any, Dict

from config import AppConfig
from database.db import utc_now_iso

logger = logging.getLogger(__name__)


@dataclass
class EmailResult:
    """Outcome of a lead notification email attempt."""

    sent: bool
    status: str  # 'sent' | 'failed' | 'not_configured'
    message: str
    error: str | None = None
    sent_at: str | None = None


def build_lead_notification_email(lead: Dict[str, Any], config: AppConfig) -> EmailMessage:
    """Compose the administrator notification email for a new lead."""
    msg = EmailMessage()
    msg["Subject"] = "New Lead Received – Codenixia AI"
    msg["From"] = config.sender_email
    msg["To"] = config.admin_email
    msg["Reply-To"] = str(lead["email"])

    body = (
        "A new prospective student inquiry has been submitted through Codenixia AI.\n\n"
        "Lead Details\n"
        "------------\n"
        f"Customer Name:     {lead['full_name']}\n"
        f"Email Address:     {lead['email']}\n"
        f"Phone Number:      {lead['phone']}\n"
        f"Interested Course: {lead['interested_course']}\n"
        f"Submitted At:      {lead['created_at']}\n\n"
        "Message:\n"
        f"{lead['message']}\n\n"
        "--\n"
        "Codenixia AI | Codenixia AI Automation System\n"
    )
    msg.set_content(body)
    return msg


def _post_resend(payload: Dict[str, Any], config: AppConfig) -> Dict[str, Any]:
    """POST an email payload to the Resend API using only the standard library."""
    request = urllib.request.Request(
        config.resend_api_url,
        data=json.dumps(payload).encode("utf-8"),
        method="POST",
        headers={
            "Authorization": f"Bearer {config.resend_api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "Codenixia-AI/1.0",
        },
    )
    with urllib.request.urlopen(request, timeout=config.email_timeout_seconds) as response:
        raw = response.read().decode("utf-8", "replace")
    return json.loads(raw) if raw else {}


def send_lead_notification(lead: Dict[str, Any], config: AppConfig) -> EmailResult:
    """Send a lead notification through the Resend HTTP API."""
    if not config.email_configured:
        warning = (
            "Email API credentials are not configured. Lead was saved, "
            "but automatic email notification was skipped."
        )
        logger.warning(warning)
        return EmailResult(
            sent=False,
            status="not_configured",
            message=warning,
            error="Resend API configuration incomplete",
        )

    email_msg = build_lead_notification_email(lead, config)
    payload = {
        "from": config.sender_email,
        "to": [config.admin_email],
        "subject": email_msg["Subject"],
        "text": email_msg.get_content(),
        "reply_to": str(lead["email"]),
    }

    try:
        result = _post_resend(payload, config)
        sent_at = utc_now_iso()
        logger.info(
            "Sent lead notification via Resend for lead id=%s (email id=%s)",
            lead.get("id"),
            result.get("id", "unknown"),
        )
        return EmailResult(
            sent=True,
            status="sent",
            message="Notification email delivered to administrator.",
            sent_at=sent_at,
        )
    except urllib.error.HTTPError as exc:
        detail = ""
        try:
            detail = exc.read().decode("utf-8", "replace")
        except Exception:  # noqa: BLE001 - best-effort error body read
            detail = ""
        error_text = f"Resend API HTTP {exc.code}: {detail or exc.reason}"
        logger.error(
            "Failed to send Resend notification for lead id=%s: %s",
            lead.get("id"),
            error_text,
        )
        return EmailResult(
            sent=False,
            status="failed",
            message=(
                "Your inquiry was saved, but the email notification could not be delivered. "
                "Our team can still view your submission and retry notification from the dashboard."
            ),
            error=error_text,
        )
    except Exception as exc:  # noqa: BLE001 - capture any network/JSON/API failure safely
        logger.exception("Failed to send Resend notification for lead id=%s", lead.get("id"))
        return EmailResult(
            sent=False,
            status="failed",
            message=(
                "Your inquiry was saved, but the email notification could not be delivered. "
                "Our team can still view your submission and retry notification from the dashboard."
            ),
            error=str(exc),
        )
