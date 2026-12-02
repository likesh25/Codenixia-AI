"""Shared pytest fixtures for BizAssist AI."""

from __future__ import annotations

import re
from pathlib import Path
from typing import Dict

import pytest

from app import create_app
from config import AppConfig


def extract_csrf_token(html: str) -> str:
    """Extract CSRF token from HTML meta tag or hidden form input."""
    meta_match = re.search(r'<meta\s+name="csrf-token"\s+content="([^"]+)"', html)
    if meta_match:
        return meta_match.group(1)
    input_match = re.search(r'name="csrf_token"\s+value="([^"]+)"', html)
    if input_match:
        return input_match.group(1)
    raise AssertionError("CSRF token not found in HTML response")


@pytest.fixture()
def make_test_app(tmp_path: Path):
    """Factory fixture to build isolated Flask test apps with temporary SQLite DBs."""

    def _factory(**overrides: object):
        db_file = tmp_path / "test_bizassist.db"
        env_overrides: Dict[str, object] = {
            "SECRET_KEY": "test-secret-key-not-for-production",
            "DATABASE_PATH": str(db_file),
            "ADMIN_USERNAME": "admin",
            "ADMIN_PASSWORD": "StrongTestPassword!123",
            "GEMINI_API_KEY": "",
            "GEMINI_MODEL": "gemini-2.5-flash",
            "SMTP_HOST": "",
            "SMTP_PORT": "587",
            "SMTP_USERNAME": "",
            "SMTP_PASSWORD": "",
            "SENDER_EMAIL": "",
            "ADMIN_EMAIL": "",
            "CHAT_RATE_LIMIT_MAX": "100",
            "LEAD_RATE_LIMIT_MAX": "100",
        }
        env_overrides.update(overrides)
        cfg = AppConfig.from_env(env_overrides)
        app = create_app(cfg)
        app.config["TESTING"] = True
        return app

    return _factory


@pytest.fixture()
def app(make_test_app):
    return make_test_app()


@pytest.fixture()
def client(app):
    return app.test_client()
