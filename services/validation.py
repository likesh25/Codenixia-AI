"""Input validation and sanitization helpers for BizAssist AI."""

from __future__ import annotations

import re
from typing import Dict, Iterable, Tuple

EMAIL_PATTERN = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")
PHONE_ALLOWED_CHARS = re.compile(r"^[0-9+\-().\s]+$")
CONTROL_CHARS = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def sanitize_text(value: object, *, max_length: int = 2000) -> str:
    """Normalize input to clean plain text without control characters."""
    if not isinstance(value, str):
        return ""
    cleaned = CONTROL_CHARS.sub("", value).strip()
    if len(cleaned) > max_length:
        cleaned = cleaned[:max_length].strip()
    return cleaned


def validate_chat_message(raw_message: object) -> Tuple[str, str | None]:
    """Validate and sanitize a visitor chat prompt."""
    message = sanitize_text(raw_message, max_length=1000)
    if not message:
        return "", "Please enter a message before sending."
    if len(message) < 2:
        return "", "Please enter a slightly longer question so BizAssist AI can help."
    return message, None


def validate_lead_payload(
    payload: Dict[str, object],
    valid_courses: Iterable[str],
) -> Tuple[Dict[str, str], Dict[str, str]]:
    """Validate lead form fields and return (cleaned_data, field_errors)."""
    valid_course_set = set(valid_courses)
    errors: Dict[str, str] = {}

    full_name = sanitize_text(payload.get("full_name"), max_length=100)
    email = sanitize_text(payload.get("email"), max_length=150).lower()
    phone = sanitize_text(payload.get("phone"), max_length=25)
    interested_course = sanitize_text(payload.get("interested_course"), max_length=100)
    message = sanitize_text(payload.get("message"), max_length=2000)

    if not full_name:
        errors["full_name"] = "Full name is required."
    elif len(full_name) < 2:
        errors["full_name"] = "Full name must be at least 2 characters."

    if not email:
        errors["email"] = "Email address is required."
    elif not EMAIL_PATTERN.match(email):
        errors["email"] = "Please enter a valid email address."

    digits_only = re.sub(r"\D", "", phone)
    if not phone:
        errors["phone"] = "Phone number is required."
    elif not PHONE_ALLOWED_CHARS.match(phone) or not (7 <= len(digits_only) <= 15):
        errors["phone"] = "Please enter a valid phone number (7 to 15 digits)."

    if not interested_course:
        errors["interested_course"] = "Please select an interested course."
    elif interested_course not in valid_course_set:
        errors["interested_course"] = "Selected course is not recognized."

    if not message:
        errors["message"] = "Please share a brief message about your goals or questions."
    elif len(message) < 5:
        errors["message"] = "Message must be at least 5 characters."

    cleaned = {
        "full_name": full_name,
        "email": email,
        "phone": phone,
        "interested_course": interested_course,
        "message": message,
    }
    return cleaned, errors
