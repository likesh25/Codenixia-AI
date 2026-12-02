"""Database persistence layer for leads and chat activity.

Supports both:
- Neon Postgres in production, via the ``DATABASE_URL`` environment variable.
- SQLite for local development and tests, via ``DATABASE_PATH``.
"""

from __future__ import annotations

import json
import threading
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from sqlalchemy import (
    Boolean,
    Column,
    Engine,
    Index,
    Integer,
    MetaData,
    Table,
    Text,
    UniqueConstraint,
    create_engine,
    event,
    func,
    select,
    text,
)

DatabaseTarget = Path | str

from .seeds import SEED_COURSES

metadata = MetaData()

leads = Table(
    "leads",
    metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("full_name", Text, nullable=False),
    Column("email", Text, nullable=False),
    Column("phone", Text, nullable=False),
    Column("interested_course", Text, nullable=False),
    Column("message", Text, nullable=False),
    Column("email_status", Text, nullable=False, server_default="pending"),
    Column("email_error", Text, nullable=True),
    Column("email_sent_at", Text, nullable=True),
    Column("created_at", Text, nullable=False),
)

chat_activity = Table(
    "chat_activity",
    metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("session_id", Text, nullable=False),
    Column("user_message", Text, nullable=False),
    Column("assistant_response", Text, nullable=False),
    Column("status", Text, nullable=False, server_default="success"),
    Column("created_at", Text, nullable=False),
)

courses_table = Table(
    "courses",
    metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("name", Text, nullable=False),
    Column("duration", Text, nullable=False, server_default=""),
    Column("level", Text, nullable=False, server_default=""),
    Column("summary", Text, nullable=False, server_default=""),
    Column("highlights_json", Text, nullable=False, server_default="[]"),
    Column("is_active", Boolean, nullable=False, server_default=text("true")),
    Column("sort_order", Integer, nullable=False, server_default=text("0")),
    Column("created_at", Text, nullable=False),
    Column("updated_at", Text, nullable=False),
    UniqueConstraint("name", name="uq_courses_name"),
)

Index("idx_leads_created_at", leads.c.created_at.desc())
Index("idx_leads_email_course", func.lower(leads.c.email), leads.c.interested_course)
Index("idx_chat_session_created", chat_activity.c.session_id, chat_activity.c.created_at.desc())

_engines: Dict[str, Engine] = {}
_engines_lock = threading.Lock()


def utc_now_iso() -> str:
    """Return current UTC timestamp in ISO-8601 format."""
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _normalize_url(target: DatabaseTarget) -> str:
    """Convert a SQLite Path or Neon URL into a SQLAlchemy connection URL."""
    if isinstance(target, Path):
        target.parent.mkdir(parents=True, exist_ok=True)
        return f"sqlite:///{target.as_posix()}"

    raw = str(target or "").strip()
    if not raw:
        return "sqlite://"
    if raw.startswith("postgres://"):
        return "postgresql+psycopg://" + raw[len("postgres://") :]
    if raw.startswith("postgresql://"):
        return "postgresql+psycopg://" + raw[len("postgresql://") :]
    return raw


def get_engine(target: DatabaseTarget) -> Engine:
    """Return a cached SQLAlchemy engine for the given target."""
    url = _normalize_url(target)
    with _engines_lock:
        engine = _engines.get(url)
        if engine is None:
            if url.startswith("sqlite"):
                engine = create_engine(
                    url,
                    connect_args={"check_same_thread": False},
                    future=True,
                )

                @event.listens_for(engine, "connect")
                def _configure_sqlite(dbapi_connection, _connection_record) -> None:
                    cursor = dbapi_connection.cursor()
                    cursor.execute("PRAGMA journal_mode=WAL;")
                    cursor.execute("PRAGMA foreign_keys=ON;")
                    cursor.close()

            else:
                engine = create_engine(
                    url,
                    pool_pre_ping=True,
                    pool_recycle=300,
                    pool_size=2,
                    max_overflow=3,
                    future=True,
                    # PgBouncer/Neon pooler doesn't support session-level prepared statements.
                    connect_args={"prepare_threshold": None},
                )
            _engines[url] = engine
        return engine


def get_connection(target: DatabaseTarget):
    """Open a SQLAlchemy connection for the configured database."""
    return get_engine(target).connect()


def check_database(target: DatabaseTarget) -> bool:
    """Return True when the database accepts a trivial query."""
    with get_connection(target) as conn:
        conn.execute(text("SELECT 1"))
    return True


def init_db(target: DatabaseTarget, schema_target: Optional[DatabaseTarget] = None) -> None:
    """Create database tables and indexes if they do not exist.

    ``schema_target`` may point at a direct (non-pooled) connection string for DDL,
    while ``target`` remains the pooled URL used for normal query traffic.
    Seeds the ``courses`` table once, the first time it is created.
    """
    schema_engine = get_engine(schema_target or target)
    metadata.create_all(schema_engine)
    seed_courses_if_empty(get_engine(target))


def seed_courses_if_empty(engine: Engine) -> None:
    """Insert seed courses when the `courses` table has no rows."""
    with engine.begin() as conn:
        count = conn.execute(text("SELECT COUNT(*) FROM courses")).scalar_one()
        if int(count or 0) > 0:
            return
        timestamp = utc_now_iso()
        for course in SEED_COURSES:
            conn.execute(
                courses_table.insert().values(
                    name=course["name"],
                    duration=course.get("duration", ""),
                    level=course.get("level", ""),
                    summary=course.get("summary", ""),
                    highlights_json=json.dumps(course.get("highlights", [])),
                    is_active=True,
                    sort_order=int(course.get("sort_order", 0)),
                    created_at=timestamp,
                    updated_at=timestamp,
                )
            )


def _row_to_course(row: Any) -> Dict[str, Any]:
    """Convert a `courses` row into the shape expected by the API/frontend."""
    data = dict(row)
    raw_highlights = data.get("highlights_json") or "[]"
    try:
        highlights = json.loads(raw_highlights) if isinstance(raw_highlights, str) else raw_highlights
    except json.JSONDecodeError:
        highlights = []
    data["highlights"] = highlights if isinstance(highlights, list) else []
    return data


def list_courses(target: DatabaseTarget, *, active_only: bool = True) -> List[Dict[str, Any]]:
    """Return courses from the database in stable display order."""
    clauses = ["is_active = :active"] if active_only else []
    params: Dict[str, Any] = {"active": True} if active_only else {}
    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    with get_connection(target) as conn:
        rows = (
            conn.execute(
                text(f"SELECT * FROM courses {where_sql} ORDER BY sort_order ASC, id ASC"),
                params,
            )
            .mappings()
            .all()
        )
    return [_row_to_course(row) for row in rows]


def list_course_names(target: DatabaseTarget) -> List[str]:
    """Return active course names from the database for validation/filtering."""
    return [str(course["name"]) for course in list_courses(target, active_only=True)]


def get_course(target: DatabaseTarget, course_id: int) -> Optional[Dict[str, Any]]:
    """Fetch one course by id."""
    with get_connection(target) as conn:
        row = conn.execute(select(courses_table).where(courses_table.c.id == course_id)).mappings().first()
    return _row_to_course(row) if row else None


def create_course(
    target: DatabaseTarget,
    *,
    name: str,
    duration: str,
    level: str,
    summary: str,
    highlights: List[str],
    is_active: bool = True,
    sort_order: int = 0,
) -> Dict[str, Any]:
    """Insert a course and return it."""
    timestamp = utc_now_iso()
    with get_engine(target).begin() as conn:
        result = conn.execute(
            courses_table.insert().values(
                name=name,
                duration=duration,
                level=level,
                summary=summary,
                highlights_json=json.dumps(highlights),
                is_active=is_active,
                sort_order=sort_order,
                created_at=timestamp,
                updated_at=timestamp,
            )
        )
        course_id = result.inserted_primary_key[0]
        row = conn.execute(select(courses_table).where(courses_table.c.id == course_id)).mappings().first()
    return _row_to_course(row)


def update_course(
    target: DatabaseTarget,
    course_id: int,
    *,
    name: str,
    duration: str,
    level: str,
    summary: str,
    highlights: List[str],
    is_active: bool,
    sort_order: int,
) -> Optional[Dict[str, Any]]:
    """Update a course and return it."""
    timestamp = utc_now_iso()
    with get_engine(target).begin() as conn:
        conn.execute(
            courses_table.update()
            .where(courses_table.c.id == course_id)
            .values(
                name=name,
                duration=duration,
                level=level,
                summary=summary,
                highlights_json=json.dumps(highlights),
                is_active=is_active,
                sort_order=sort_order,
                updated_at=timestamp,
            )
        )
        row = conn.execute(select(courses_table).where(courses_table.c.id == course_id)).mappings().first()
    return _row_to_course(row) if row else None


def delete_course(target: DatabaseTarget, course_id: int) -> bool:
    """Delete a course by id."""
    with get_engine(target).begin() as conn:
        result = conn.execute(courses_table.delete().where(courses_table.c.id == course_id))
    return int(result.rowcount or 0) > 0


def find_recent_duplicate_lead(
    target: DatabaseTarget,
    email: str,
    interested_course: str,
    window_minutes: int = 15,
) -> Optional[Dict[str, Any]]:
    """Return a matching lead submitted with the same email and course within window_minutes."""
    cutoff = (datetime.now(timezone.utc) - timedelta(minutes=window_minutes)).strftime(
        "%Y-%m-%dT%H:%M:%SZ"
    )
    with get_connection(target) as conn:
        row = (
            conn.execute(
                text(
                    """
                    SELECT id, full_name, email, interested_course, created_at
                    FROM leads
                    WHERE LOWER(email) = LOWER(:email)
                      AND interested_course = :course
                      AND created_at >= :cutoff
                    ORDER BY id DESC
                    LIMIT 1
                    """
                ),
                {
                    "email": email.strip(),
                    "course": interested_course.strip(),
                    "cutoff": cutoff,
                },
            )
            .mappings()
            .first()
        )
    return dict(row) if row else None


def create_lead(
    target: DatabaseTarget,
    *,
    full_name: str,
    email: str,
    phone: str,
    interested_course: str,
    message: str,
    created_at: Optional[str] = None,
) -> Dict[str, Any]:
    """Insert a new lead row and return the persisted record."""
    timestamp = created_at or utc_now_iso()
    with get_engine(target).begin() as conn:
        result = conn.execute(
            leads.insert().values(
                full_name=full_name,
                email=email,
                phone=phone,
                interested_course=interested_course,
                message=message,
                email_status="pending",
                email_error=None,
                email_sent_at=None,
                created_at=timestamp,
            )
        )
        lead_id = result.inserted_primary_key[0]
        row = conn.execute(select(leads).where(leads.c.id == lead_id)).mappings().first()
    return dict(row)


def update_lead_email_status(
    target: DatabaseTarget,
    lead_id: int,
    *,
    email_status: str,
    email_error: Optional[str] = None,
    email_sent_at: Optional[str] = None,
) -> Optional[Dict[str, Any]]:
    """Update email notification status metadata for an existing lead."""
    with get_engine(target).begin() as conn:
        conn.execute(
            leads.update()
            .where(leads.c.id == lead_id)
            .values(
                email_status=email_status,
                email_error=email_error,
                email_sent_at=email_sent_at,
            )
        )
        row = conn.execute(select(leads).where(leads.c.id == lead_id)).mappings().first()
    return dict(row) if row else None


def get_lead_by_id(target: DatabaseTarget, lead_id: int) -> Optional[Dict[str, Any]]:
    """Fetch a single lead record by primary key."""
    with get_connection(target) as conn:
        row = conn.execute(select(leads).where(leads.c.id == lead_id)).mappings().first()
    return dict(row) if row else None


def query_leads(
    target: DatabaseTarget,
    *,
    search: str = "",
    course: str = "",
    email_status: str = "",
    sort: str = "newest",
) -> List[Dict[str, Any]]:
    """Query leads with parameterized search, filtering, and safe sort mapping."""
    clauses: List[str] = []
    params: Dict[str, Any] = {}

    cleaned_search = search.strip()
    if cleaned_search:
        clauses.append(
            "(LOWER(full_name) LIKE LOWER(:search) "
            "OR LOWER(email) LIKE LOWER(:search) "
            "OR LOWER(phone) LIKE LOWER(:search) "
            "OR LOWER(message) LIKE LOWER(:search))"
        )
        params["search"] = f"%{cleaned_search}%"

    cleaned_course = course.strip()
    if cleaned_course and cleaned_course.lower() != "all":
        clauses.append("interested_course = :course")
        params["course"] = cleaned_course

    cleaned_status = email_status.strip().lower()
    if cleaned_status and cleaned_status != "all":
        clauses.append("email_status = :email_status")
        params["email_status"] = cleaned_status

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    sort_map = {
        "newest": "created_at DESC, id DESC",
        "oldest": "created_at ASC, id ASC",
        "name_asc": "LOWER(full_name) ASC, id DESC",
        "name_desc": "LOWER(full_name) DESC, id DESC",
    }
    order_sql = sort_map.get(sort, sort_map["newest"])

    with get_connection(target) as conn:
        rows = (
            conn.execute(
                text(f"SELECT * FROM leads {where_sql} ORDER BY {order_sql}"),
                params,
            )
            .mappings()
            .all()
        )
    return [dict(row) for row in rows]


def log_chat_activity(
    target: DatabaseTarget,
    *,
    session_id: str,
    user_message: str,
    assistant_response: str,
    status: str = "success",
    created_at: Optional[str] = None,
) -> int:
    """Persist a chatbot user/assistant exchange."""
    timestamp = created_at or utc_now_iso()
    with get_engine(target).begin() as conn:
        result = conn.execute(
            chat_activity.insert().values(
                session_id=session_id,
                user_message=user_message,
                assistant_response=assistant_response,
                status=status,
                created_at=timestamp,
            )
        )
        return int(result.inserted_primary_key[0])


def get_dashboard_metrics(target: DatabaseTarget, known_courses: List[str]) -> Dict[str, Any]:
    """Compute summary counts, course-wise breakdown, and recent chat metrics."""
    seven_days_ago = (datetime.now(timezone.utc) - timedelta(days=7)).strftime(
        "%Y-%m-%dT%H:%M:%SZ"
    )
    twenty_four_hours_ago = (datetime.now(timezone.utc) - timedelta(hours=24)).strftime(
        "%Y-%m-%dT%H:%M:%SZ"
    )

    with get_connection(target) as conn:
        total_leads = conn.execute(text("SELECT COUNT(*) FROM leads")).scalar_one()
        recent_leads_count = conn.execute(
            text("SELECT COUNT(*) FROM leads WHERE created_at >= :cutoff"),
            {"cutoff": seven_days_ago},
        ).scalar_one()
        failed_emails_count = conn.execute(
            text(
                "SELECT COUNT(*) FROM leads "
                "WHERE email_status IN ('failed', 'not_configured')"
            )
        ).scalar_one()
        total_chats_count = conn.execute(text("SELECT COUNT(*) FROM chat_activity")).scalar_one()
        recent_chats_count = conn.execute(
            text("SELECT COUNT(*) FROM chat_activity WHERE created_at >= :cutoff"),
            {"cutoff": twenty_four_hours_ago},
        ).scalar_one()

        course_rows = (
            conn.execute(
                text(
                    "SELECT interested_course, COUNT(*) AS cnt "
                    "FROM leads GROUP BY interested_course"
                )
            )
            .mappings()
            .all()
        )
        raw_course_counts = {
            row["interested_course"]: int(row["cnt"]) for row in course_rows
        }

        recent_chats = (
            conn.execute(
                text(
                    """
                    SELECT id, session_id, user_message, assistant_response, status, created_at
                    FROM chat_activity
                    ORDER BY created_at DESC, id DESC
                    LIMIT 8
                    """
                )
            )
            .mappings()
            .all()
        )

    course_breakdown = []
    for name in known_courses:
        count = raw_course_counts.get(name, 0)
        percentage = round((count / total_leads) * 100) if total_leads else 0
        course_breakdown.append({"name": name, "count": count, "percentage": percentage})

    return {
        "total_leads": int(total_leads),
        "recent_leads_count": int(recent_leads_count),
        "failed_emails_count": int(failed_emails_count),
        "total_chats_count": int(total_chats_count),
        "recent_chats_count": int(recent_chats_count),
        "course_breakdown": course_breakdown,
        "recent_chats": [dict(row) for row in recent_chats],
    }
