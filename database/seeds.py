"""One-time seed data for the dynamic `courses` table.

These values are inserted once into the database on first startup. The app always reads
courses from the database at runtime; editing this seed list does not affect an existing
`courses` table. Add/edit/remove courses in Postgres (Neon) or via admin tooling instead.
"""

from __future__ import annotations

from typing import Any, Dict, List

SEED_COURSES: List[Dict[str, Any]] = [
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
        "sort_order": 10,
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
        "sort_order": 20,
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
        "sort_order": 30,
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
        "sort_order": 40,
    },
    {
        "name": "Dummy Course 1",
        "duration": "4 weeks",
        "level": "Any level",
        "summary": (
            "Placeholder demo course for testing layouts, lead capture, filtering, "
            "and AI-grounded responses. Replace with real course details before launch."
        ),
        "highlights": ["Sample topic A", "Sample topic B", "Demo project placeholder", "Safe dummy data"],
        "sort_order": 50,
    },
    {
        "name": "Dummy Course 2",
        "duration": "6 weeks",
        "level": "Any level",
        "summary": (
            "Second placeholder course for previewing multi-course UI, metrics, "
            "and admin dashboards. Replace with real course details before launch."
        ),
        "highlights": ["Sample module C", "Sample module D", "Practice exercises placeholder", "Dummy data for demos"],
        "sort_order": 60,
    },
]
