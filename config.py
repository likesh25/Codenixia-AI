"""Application configuration and domain catalog for BizAssist AI."""

from __future__ import annotations

import os
import secrets
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List

from dotenv import load_dotenv
from werkzeug.security import generate_password_hash

BASE_DIR = Path(__file__).resolve().parent

# Load .env if present (never overrides already-set process environment variables)
load_dotenv(BASE_DIR / ".env")


COURSES: List[Dict[str, object]] = [
    {
        "name": "Python Programming",
        "duration": "8 weeks",
        "level": "Beginner to Intermediate",
        "summary": (
            "Build a strong programming foundation covering Python syntax, data structures, "
            "object-oriented design, file handling, APIs, and practical automation scripts."
        ),
        "highlights": [
            "Core Python syntax, functions, and error handling",
            "Data structures, OOP, and modular project design",
            "Working with files, JSON, REST APIs, and SQLite",
            "Guided capstone scripting project",
        ],
    },
    {
        "name": "Web Development",
        "duration": "10 weeks",
        "level": "Beginner to Intermediate",
        "summary": (
            "Learn end-to-end web engineering with semantic HTML5, modern CSS3, Bootstrap 5, "
            "JavaScript, Python Flask backends, and relational databases."
        ),
        "highlights": [
            "Responsive layouts with HTML5, CSS3, and Bootstrap 5",
            "Interactive frontend logic with modern JavaScript",
            "Server-side routing, forms, and APIs with Python Flask",
            "Database persistence and deployment fundamentals",
        ],
    },
    {
        "name": "Artificial Intelligence & Machine Learning",
        "duration": "12 weeks",
        "level": "Intermediate",
        "summary": (
            "Master core machine learning concepts, supervised and unsupervised models, "
            "prompt engineering, and practical LLM application integration."
        ),
        "highlights": [
            "Data preprocessing, feature engineering, and model evaluation",
            "Supervised & unsupervised learning workflows in Python",
            "Applied generative AI and LLM API integration",
            "End-to-end AI assistant design patterns",
        ],
    },
    {
        "name": "Cloud Computing",
        "duration": "8 weeks",
        "level": "Beginner to Intermediate",
        "summary": (
            "Understand cloud architecture, Linux fundamentals, containerization basics, "
            "managed storage, CI/CD workflows, and web application hosting."
        ),
        "highlights": [
            "Cloud service models, networking, and security basics",
            "Linux server administration and environment configuration",
            "Containerization concepts and managed database options",
            "Deploying and monitoring production web applications",
        ],
    },
]

COURSE_NAMES: List[str] = [str(course["name"]) for course in COURSES]


def _parse_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _parse_int(value: str | None, default: int) -> int:
    if value is None or not value.strip():
        return default
    try:
        return int(value.strip())
    except ValueError:
        return default


def resolve_database_path(raw_path: str | None) -> Path:
    """Resolve DATABASE_PATH relative to project root unless already absolute."""
    target = (raw_path or "instance/bizassist.db").strip() or "instance/bizassist.db"
    path = Path(target)
    if not path.is_absolute():
        path = BASE_DIR / path
    return path


@dataclass
class AppConfig:
    """Typed runtime configuration loaded from environment variables."""

    secret_key: str
    secret_key_is_ephemeral: bool
    database_path: Path
    session_cookie_secure: bool
    gemini_api_key: str
    gemini_model: str
    gemini_timeout_seconds: int
    admin_username: str
    admin_password_hash: str
    admin_configured: bool
    smtp_host: str
    smtp_port: int
    smtp_use_tls: bool
    smtp_use_ssl: bool
    smtp_username: str
    smtp_password: str
    sender_email: str
    admin_email: str
    smtp_timeout_seconds: int
    chat_rate_limit_max: int
    chat_rate_limit_window_seconds: int
    lead_rate_limit_max: int
    lead_rate_limit_window_seconds: int

    @classmethod
    def from_env(cls, overrides: Dict[str, object] | None = None) -> "AppConfig":
        """Build AppConfig from environment variables with optional test overrides."""
        env = dict(os.environ)
        if overrides:
            for key, val in overrides.items():
                if val is not None:
                    env[key] = str(val)

        raw_secret = (env.get("SECRET_KEY") or "").strip()
        secret_is_ephemeral = not bool(raw_secret)
        secret_key = raw_secret if raw_secret else secrets.token_hex(32)

        raw_admin_user = (env.get("ADMIN_USERNAME") or "admin").strip() or "admin"
        raw_admin_hash = (env.get("ADMIN_PASSWORD_HASH") or "").strip()
        raw_admin_pass = (env.get("ADMIN_PASSWORD") or "").strip()

        if raw_admin_hash:
            admin_password_hash = raw_admin_hash
            admin_configured = True
        elif raw_admin_pass:
            admin_password_hash = generate_password_hash(raw_admin_pass)
            admin_configured = True
        else:
            admin_password_hash = ""
            admin_configured = False

        smtp_port = _parse_int(env.get("SMTP_PORT"), 587)
        smtp_use_ssl = _parse_bool(env.get("SMTP_USE_SSL"), default=(smtp_port == 465))
        smtp_use_tls = _parse_bool(env.get("SMTP_USE_TLS"), default=(not smtp_use_ssl))

        return cls(
            secret_key=secret_key,
            secret_key_is_ephemeral=secret_is_ephemeral,
            database_path=resolve_database_path(env.get("DATABASE_PATH")),
            session_cookie_secure=_parse_bool(env.get("SESSION_COOKIE_SECURE"), False),
            gemini_api_key=(env.get("GEMINI_API_KEY") or "").strip(),
            gemini_model=(env.get("GEMINI_MODEL") or "gemini-3.5-flash-lite").strip()
            or "gemini-3.5-flash-lite",
            gemini_timeout_seconds=max(5, _parse_int(env.get("GEMINI_TIMEOUT_SECONDS"), 20)),
            admin_username=raw_admin_user,
            admin_password_hash=admin_password_hash,
            admin_configured=admin_configured,
            smtp_host=(env.get("SMTP_HOST") or "").strip(),
            smtp_port=smtp_port,
            smtp_use_tls=smtp_use_tls,
            smtp_use_ssl=smtp_use_ssl,
            smtp_username=(env.get("SMTP_USERNAME") or "").strip(),
            smtp_password=(env.get("SMTP_PASSWORD") or "").strip(),
            sender_email=(env.get("SENDER_EMAIL") or "").strip(),
            admin_email=(env.get("ADMIN_EMAIL") or "").strip(),
            smtp_timeout_seconds=max(3, _parse_int(env.get("SMTP_TIMEOUT_SECONDS"), 15)),
            chat_rate_limit_max=max(1, _parse_int(env.get("CHAT_RATE_LIMIT_MAX"), 30)),
            chat_rate_limit_window_seconds=max(
                10, _parse_int(env.get("CHAT_RATE_LIMIT_WINDOW_SECONDS"), 300)
            ),
            lead_rate_limit_max=max(1, _parse_int(env.get("LEAD_RATE_LIMIT_MAX"), 10)),
            lead_rate_limit_window_seconds=max(
                10, _parse_int(env.get("LEAD_RATE_LIMIT_WINDOW_SECONDS"), 300)
            ),
        )

    @property
    def smtp_configured(self) -> bool:
        """Return True when all required SMTP parameters and credentials are present."""
        required = (
            self.smtp_host,
            self.smtp_username,
            self.smtp_password,
            self.sender_email,
            self.admin_email,
        )
        if not all(required):
            return False
        placeholder_tokens = ("your-smtp-", "example.com", "change-this")
        for value in (self.smtp_username, self.smtp_password, self.sender_email, self.admin_email):
            lowered = value.lower()
            if any(token in lowered for token in placeholder_tokens):
                return False
        return True
