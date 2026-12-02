def test_admin_course_crud(make_test_app):
    app = make_test_app(ADMIN_USERNAME="admin@gmail.com", ADMIN_PASSWORD="likesh#123")
    client = app.test_client()

    cfg = client.get("/api/config").get_json()
    login = client.post(
        "/api/admin/login",
        json={"username": "admin@gmail.com", "password": "likesh#123", "csrf_token": cfg["csrf_token"]},
        headers={"X-CSRF-Token": cfg["csrf_token"]},
    )
    assert login.status_code == 200
    token = login.get_json()["csrf_token"]

    created = client.post(
        "/api/admin/courses",
        json={
            "name": "Robotics Engineering",
            "duration": "10 weeks",
            "level": "Intermediate",
            "summary": "Build robot prototypes.",
            "highlights": ["Sensors", "Actuators"],
            "is_active": True,
            "sort_order": 70,
        },
        headers={"X-CSRF-Token": token},
    )
    assert created.status_code == 201
    course = created.get_json()["course"]
    course_id = course["id"]
    assert course["name"] == "Robotics Engineering"
    assert course["highlights"] == ["Sensors", "Actuators"]

    updated = client.put(
        f"/api/admin/courses/{course_id}",
        json={
            "name": "Robotics Engineering",
            "duration": "12 weeks",
            "level": "Advanced",
            "summary": "Build autonomous robot prototypes.",
            "highlights": ["Sensors", "Control systems"],
            "is_active": True,
            "sort_order": 75,
        },
        headers={"X-CSRF-Token": token},
    )
    assert updated.status_code == 200
    assert updated.get_json()["course"]["duration"] == "12 weeks"
    assert updated.get_json()["course"]["highlights"] == ["Sensors", "Control systems"]

    assert any(c["name"] == "Robotics Engineering" for c in client.get("/api/config").get_json()["courses"])

    deleted = client.delete(f"/api/admin/courses/{course_id}", headers={"X-CSRF-Token": token})
    assert deleted.status_code == 200
    assert deleted.get_json()["ok"] is True
    assert all(c["name"] != "Robotics Engineering" for c in client.get("/api/config").get_json()["courses"])
