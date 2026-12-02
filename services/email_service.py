"""SMTP email automation service for TechNova Academy lead notifications."""

from __future__ import annotations

import logging
import smtplib
import ssl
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
    msg["Subject"] = "New Lead Received – TechNova Academy"
    msg["From"] = config.sender_email
    msg["To"] = config.admin_email
    msg["Reply-To"] = str(lead["email"])

    body = (
        "A new prospective student inquiry has been submitted through BizAssist AI.\n\n"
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
        "TechNova Academy | BizAssist AI Automation System\n"
    )
    msg.set_content(body)
    return msg


def send_lead_notification(lead: Dict[str, Any], config: AppConfig) -> EmailResult:
    """Send an SMTP notification email to the configured admin recipient."""
    if not config.smtp_configured:
        warning = (
            "SMTP email credentials are not configured. Lead was saved, "
            "but automatic email notification was skipped."
        )
        logger.warning(warning)
        return EmailResult(
            sent=False,
            status="not_configured",
            message=warning,
            error="SMTP configuration incomplete",
        )

    email_msg = build_lead_notification_email(lead, config)
    ssl_context = ssl.create_default_context()

    try:
        if config.smtp_use_ssl:
            with smtplib.SMTP_SSL(
                config.smtp_host,
                config.smtp_port,
                timeout=config.smtp_timeout_seconds,
                context=ssl_context,
            ) as server:
                server.login(config.smtp_username, config.smtp_password)
                server.send_message(email_msg)
        else:
            with smtplib.SMTP(
                config.smtp_host,
                config.smtp_port,
                timeout=config.smtp_timeout_seconds,
            ) as server:
                server.ehlo()
                if config.smtp_use_tls:
                    server.starttls(context=ssl_context)
                    server.ehlo()
                server.login(config.smtp_username, config.smtp_password)
                server.send_message(email_msg)

        sent_at = utc_now_iso()
        return EmailResult(
            sent=True,
            status="sent",
            message="Notification email delivered to administrator.",
            sent_at=sent_at,
        )
    except Exception as exc:  # noqa: BLE001 - capture any SMTP/network/auth failure safely
        logger.exception("Failed to send SMTP notification for lead id=%s", lead.get("id"))
        return EmailResult(
            sent=False,
            status="failed",
            message=(
                "Your inquiry was saved, but the email notification could not be delivered. "
                "Our team can still view your submission and retry notification from the dashboard."
            ),
            error=str(exc),
        )
