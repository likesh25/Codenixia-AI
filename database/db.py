"""SQLite persistence layer for leads and chat activity."""

from __future__ import annotations

import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional


def utc_now_iso() -> str:
    """Return current UTC timestamp in ISO-8601 format."""
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def get_connection(db_path: Path) -> sqlite3.Connection:
    """Open a configured SQLite connection ensuring the parent directory exists."""
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), timeout=10.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


def init_db(db_path: Path) -> None:
    """Create database tables and indexes if they do not exist."""
    with get_connection(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS leads (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL,
                phone TEXT NOT NULL,
                interested_course TEXT NOT NULL,
                message TEXT NOT NULL,
                email_status TEXT NOT NULL DEFAULT 'pending',
                email_error TEXT,
                email_sent_at TEXT,
                created_at TEXT NOT NULL
            );
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS chat_activity (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                user_message TEXT NOT NULL,
                assistant_response TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'success',
                created_at TEXT NOT NULL
            );
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads (created_at DESC);"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_leads_email_course ON leads (LOWER(email), interested_course);"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_chat_session_created ON chat_activity (session_id, created_at DESC);"
        )
        conn.commit()


def find_recent_duplicate_lead(
    db_path: Path,
    email: str,
    interested_course: str,
    window_minutes: int = 15,
) -> Optional[Dict[str, Any]]:
    """Return a matching lead submitted with the same email and course within window_minutes."""
    cutoff = (datetime.now(timezone.utc) - timedelta(minutes=window_minutes)).strftime(
        "%Y-%m-%dT%H:%M:%SZ"
    )
    with get_connection(db_path) as conn:
        row = conn.execute(
            """
            SELECT id, full_name, email, interested_course, created_at
            FROM leads
            WHERE LOWER(email) = LOWER(?)
              AND interested_course = ?
              AND created_at >= ?
            ORDER BY id DESC
            LIMIT 1
            """,
            (email.strip(), interested_course.strip(), cutoff),
        ).fetchone()
    return dict(row) if row else None


def create_lead(
    db_path: Path,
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
    with get_connection(db_path) as conn:
        cursor = conn.execute(
            """
            INSERT INTO leads (
                full_name, email, phone, interested_course, message,
                email_status, email_error, email_sent_at, created_at
            )
            VALUES (?, ?, ?, ?, ?, 'pending', NULL, NULL, ?)
            """,
            (full_name, email, phone, interested_course, message, timestamp),
        )
        lead_id = cursor.lastrowid
        conn.commit()
        row = conn.execute("SELECT * FROM leads WHERE id = ?", (lead_id,)).fetchone()
    return dict(row)


def update_lead_email_status(
    db_path: Path,
    lead_id: int,
    *,
    email_status: str,
    email_error: Optional[str] = None,
    email_sent_at: Optional[str] = None,
) -> Optional[Dict[str, Any]]:
    """Update email notification status metadata for an existing lead."""
    with get_connection(db_path) as conn:
        conn.execute(
            """
            UPDATE leads
            SET email_status = ?,
                email_error = ?,
                email_sent_at = ?
            WHERE id = ?
            """,
            (email_status, email_error, email_sent_at, lead_id),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM leads WHERE id = ?", (lead_id,)).fetchone()
    return dict(row) if row else None


def get_lead_by_id(db_path: Path, lead_id: int) -> Optional[Dict[str, Any]]:
    """Fetch a single lead record by primary key."""
    with get_connection(db_path) as conn:
        row = conn.execute("SELECT * FROM leads WHERE id = ?", (lead_id,)).fetchone()
    return dict(row) if row else None


def query_leads(
    db_path: Path,
    *,
    search: str = "",
    course: str = "",
    email_status: str = "",
    sort: str = "newest",
) -> List[Dict[str, Any]]:
    """Query leads with parameterized search, filtering, and safe sort mapping."""
    clauses: List[str] = []
    params: List[Any] = []

    cleaned_search = search.strip()
    if cleaned_search:
        like_term = f"%{cleaned_search}%"
        clauses.append(
            "(full_name LIKE ? OR email LIKE ? OR phone LIKE ? OR message LIKE ?)"
        )
        params.extend([like_term, like_term, like_term, like_term])

    cleaned_course = course.strip()
    if cleaned_course and cleaned_course.lower() != "all":
        clauses.append("interested_course = ?")
        params.append(cleaned_course)

    cleaned_status = email_status.strip().lower()
    if cleaned_status and cleaned_status != "all":
        clauses.append("email_status = ?")
        params.append(cleaned_status)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    sort_map = {
        "newest": "created_at DESC, id DESC",
        "oldest": "created_at ASC, id ASC",
        "name_asc": "LOWER(full_name) ASC, id DESC",
        "name_desc": "LOWER(full_name) DESC, id DESC",
    }
    order_sql = sort_map.get(sort, sort_map["newest"])

    with get_connection(db_path) as conn:
        rows = conn.execute(
            f"SELECT * FROM leads {where_sql} ORDER BY {order_sql}",
            tuple(params),
        ).fetchall()
    return [dict(row) for row in rows]


def log_chat_activity(
    db_path: Path,
    *,
    session_id: str,
    user_message: str,
    assistant_response: str,
    status: str = "success",
    created_at: Optional[str] = None,
) -> int:
    """Persist a chatbot user/assistant exchange."""
    timestamp = created_at or utc_now_iso()
    with get_connection(db_path) as conn:
        cursor = conn.execute(
            """
            INSERT INTO chat_activity (session_id, user_message, assistant_response, status, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (session_id, user_message, assistant_response, status, timestamp),
        )
        conn.commit()
        return int(cursor.lastrowid)


def get_dashboard_metrics(db_path: Path, known_courses: List[str]) -> Dict[str, Any]:
    """Compute summary counts, course-wise breakdown, and recent chat metrics."""
    seven_days_ago = (datetime.now(timezone.utc) - timedelta(days=7)).strftime(
        "%Y-%m-%dT%H:%M:%SZ"
    )
    twenty_four_hours_ago = (datetime.now(timezone.utc) - timedelta(hours=24)).strftime(
        "%Y-%m-%dT%H:%M:%SZ"
    )

    with get_connection(db_path) as conn:
        total_leads = conn.execute("SELECT COUNT(*) FROM leads").fetchone()[0]
        recent_leads_count = conn.execute(
            "SELECT COUNT(*) FROM leads WHERE created_at >= ?",
            (seven_days_ago,),
        ).fetchone()[0]
        failed_emails_count = conn.execute(
            "SELECT COUNT(*) FROM leads WHERE email_status IN ('failed', 'not_configured')"
        ).fetchone()[0]
        total_chats_count = conn.execute("SELECT COUNT(*) FROM chat_activity").fetchone()[0]
        recent_chats_count = conn.execute(
            "SELECT COUNT(*) FROM chat_activity WHERE created_at >= ?",
            (twenty_four_hours_ago,),
        ).fetchone()[0]

        course_rows = conn.execute(
            "SELECT interested_course, COUNT(*) AS cnt FROM leads GROUP BY interested_course"
        ).fetchall()
        raw_course_counts = {row["interested_course"]: int(row["cnt"]) for row in course_rows}

        recent_chats = conn.execute(
            """
            SELECT id, session_id, user_message, assistant_response, status, created_at
            FROM chat_activity
            ORDER BY created_at DESC, id DESC
            LIMIT 8
            """
        ).fetchall()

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
