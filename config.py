"""Application configuration for Codenixia AI."""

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
    database_url: str
    database_url_unpooled: str
    session_cookie_secure: bool
    cross_site_cookies: bool
    frontend_origins: List[str]
    gemini_api_key: str
    gemini_model: str
    gemini_timeout_seconds: int
    admin_username: str
    admin_password_hash: str
    admin_configured: bool
    resend_api_key: str
    resend_api_url: str
    sender_email: str
    admin_email: str
    email_timeout_seconds: int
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

        return cls(
            secret_key=secret_key,
            secret_key_is_ephemeral=secret_is_ephemeral,
            database_path=resolve_database_path(env.get("DATABASE_PATH")),
            database_url=(env.get("DATABASE_URL") or "").strip(),
            database_url_unpooled=(env.get("DATABASE_URL_UNPOOLED") or "").strip(),
            session_cookie_secure=_parse_bool(env.get("SESSION_COOKIE_SECURE"), False),
            cross_site_cookies=_parse_bool(env.get("CROSS_SITE_COOKIES"), False),
            frontend_origins=[
                origin.strip().rstrip("/")
                for origin in (env.get("FRONTEND_ORIGINS") or "").split(",")
                if origin.strip()
            ],
            gemini_api_key=(env.get("GEMINI_API_KEY") or "").strip(),
            gemini_model=(env.get("GEMINI_MODEL") or "gemini-3.5-flash-lite").strip()
            or "gemini-3.5-flash-lite",
            gemini_timeout_seconds=max(5, _parse_int(env.get("GEMINI_TIMEOUT_SECONDS"), 20)),
            admin_username=raw_admin_user,
            admin_password_hash=admin_password_hash,
            admin_configured=admin_configured,
            resend_api_key=(env.get("RESEND_API_KEY") or "").strip(),
            resend_api_url=(env.get("RESEND_API_URL") or "https://api.resend.com/emails").strip()
            or "https://api.resend.com/emails",
            sender_email=(env.get("SENDER_EMAIL") or "").strip(),
            admin_email=(env.get("ADMIN_EMAIL") or "").strip(),
            email_timeout_seconds=max(3, _parse_int(env.get("EMAIL_TIMEOUT_SECONDS"), 15)),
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
    def database_target(self) -> object:
        """Return the Neon Postgres URL when set, otherwise the local SQLite path."""
        return self.database_url or self.database_path

    @property
    def schema_target(self) -> object:
        """Return a direct (non-pooled) target for schema creation when available."""
        if self.database_url:
            return self.database_url_unpooled or self.database_url
        return self.database_target

    @property
    def email_configured(self) -> bool:
        """Return True when the Resend API key and required addresses are present."""
        required = (
            self.resend_api_key,
            self.resend_api_url,
            self.sender_email,
            self.admin_email,
        )
        if not all(required):
            return False
        placeholder_tokens = ("your-resend-", "example.com", "change-this", "re_xxxxxxxx")
        for value in (self.resend_api_key, self.sender_email, self.admin_email):
            lowered = value.lower()
            if any(token in lowered for token in placeholder_tokens):
                return False
        return True
