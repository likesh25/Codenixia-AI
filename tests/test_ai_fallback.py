"""Unit tests for the resilient, catalog-grounded fallback replies."""

from __future__ import annotations

from types import SimpleNamespace

from services.ai_service import (
    build_fallback_reply,
    build_system_prompt,
    check_gemini_connection,
    _match_courses,
)

COURSES = [
    {
        "name": "Python Programming",
        "duration": "8 weeks",
        "level": "Beginner to Intermediate",
        "summary": "Build a strong programming foundation with Python, files, APIs, and automation.",
        "highlights": ["Core Python syntax", "Data structures and OOP", "Files, JSON, and REST APIs"],
    },
    {
        "name": "Web Development",
        "duration": "10 weeks",
        "level": "Beginner to Intermediate",
        "summary": "Learn end-to-end web engineering with HTML, CSS, JavaScript, and Flask.",
        "highlights": ["Responsive layouts", "JavaScript logic", "Flask backends"],
    },
    {
        "name": "Artificial Intelligence & Machine Learning",
        "duration": "12 weeks",
        "level": "Intermediate",
        "summary": "Master core machine learning concepts and applied LLM integration.",
        "highlights": ["Model evaluation", "Supervised learning", "LLM API integration"],
    },
    {
        "name": "Cloud Computing",
        "duration": "8 weeks",
        "level": "Beginner to Intermediate",
        "summary": "Understand cloud architecture, Linux, containers, and deployment.",
        "highlights": ["Cloud service models", "Linux administration", "CI/CD workflows"],
    },
]


def test_numpy_interest_maps_to_python_course():
    reply = build_fallback_reply("I also have interest in numpy, then which course is suitable for me?", COURSES)

    assert "Python Programming" in reply
    assert "numpy" in reply.lower()
    assert "8 weeks" in reply


def test_comparison_request_lists_catalog_courses():
    reply = build_fallback_reply("compare the best course for me", COURSES)

    assert "compare" in reply.lower()
    for course in COURSES:
        assert course["name"] in reply


def test_beginner_comparison_prefers_beginner_friendly_courses():
    reply = build_fallback_reply("Which course is best for a complete beginner?", COURSES)

    assert "Python Programming" in reply
    assert "Web Development" in reply
    assert "Cloud Computing" in reply
    assert "Artificial Intelligence & Machine Learning" not in reply


def test_unrelated_course_is_not_falsely_matched():
    assert _match_courses("Do you offer a robotics engineering course?", COURSES) == []

    reply = build_fallback_reply("Do you offer a robotics engineering course?", COURSES)
    assert "don't have" in reply.lower()
    assert "Likesh" in reply


def test_system_prompt_grounds_tool_topics_and_comparisons():
    prompt = build_system_prompt(COURSES)

    assert "NumPy" in prompt
    assert "compare courses" in prompt
    for course in COURSES:
        assert course["name"] in prompt


def test_system_prompt_requires_same_language_reply():
    prompt = build_system_prompt(COURSES)

    assert "same language" in prompt
    assert "Hindi" in prompt
    assert "Hinglish" in prompt


def test_gemini_diagnostic_reports_missing_key_without_calling_api():
    config = SimpleNamespace(
        gemini_api_key="",
        gemini_model="gemini-3.5-flash-lite",
        gemini_timeout_seconds=20,
    )

    status = check_gemini_connection(config)

    assert status["configured"] is False
    assert status["ok"] is False
    assert "not configured" in status["error"]



