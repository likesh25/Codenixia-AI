"""Shared pytest fixtures for Codenixia AI.

Tests run against a dedicated Neon Postgres branch (``TEST_DATABASE_URL``).
SQLite is not supported. Each test gets a clean schema.
"""

from __future__ import annotations

import os
import re
from typing import Dict

import pytest

from app import create_app
from config import AppConfig
from database.db import get_engine, init_db, metadata

TEST_DATABASE_URL = (os.environ.get("TEST_DATABASE_URL") or "").strip()
TEST_DATABASE_URL_UNPOOLED = (
    os.environ.get("TEST_DATABASE_URL_UNPOOLED") or TEST_DATABASE_URL
).strip()


def _require_test_database() -> None:
    if not TEST_DATABASE_URL:
        pytest.fail(
            "TEST_DATABASE_URL is not set. Point it at a dedicated Neon test "
            "branch (never the production branch) before running tests."
        )


def _reset_schema() -> None:
    """Drop every application table so each test starts from a clean schema."""
    _require_test_database()
    metadata.drop_all(get_engine(TEST_DATABASE_URL_UNPOOLED))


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
def database_url() -> str:
    """Return a clean Neon test database URL with the schema created."""
    _reset_schema()
    init_db(TEST_DATABASE_URL, schema_target=TEST_DATABASE_URL_UNPOOLED)
    return TEST_DATABASE_URL


@pytest.fixture()
def make_test_app():
    """Factory fixture to build isolated Flask test apps on the Neon test branch."""

    def _factory(**overrides: object):
        _reset_schema()
        env_overrides: Dict[str, object] = {
            "SECRET_KEY": "test-secret-key-not-for-production",
            "DATABASE_URL": TEST_DATABASE_URL,
            "DATABASE_URL_UNPOOLED": TEST_DATABASE_URL_UNPOOLED,
            "CROSS_SITE_COOKIES": "false",
            "FRONTEND_ORIGINS": "",
            "ADMIN_USERNAME": "admin",
            "ADMIN_PASSWORD": "StrongTestPassword!123",
            "GEMINI_API_KEY": "",
            "GEMINI_MODEL": "gemini-2.5-flash",
            "RESEND_API_KEY": "",
            "RESEND_API_URL": "https://api.resend.com/emails",
            "SENDER_EMAIL": "",
            "ADMIN_EMAIL": "",
            "EMAIL_TIMEOUT_SECONDS": "15",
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
