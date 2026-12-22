from __future__ import annotations

from datetime import datetime, timedelta, timezone

from trivia_api.models import UserSession

from .conftest import ADMIN_EMAIL, ADMIN_PASSWORD


def test_login_sets_httponly_cookie(client, admin_user):
    r = client.post("/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200
    assert r.json() == {"id": admin_user.id, "email": ADMIN_EMAIL, "role": "admin"}
    cookie = r.headers["set-cookie"].lower()
    assert "trivia_session=" in cookie
    assert "httponly" in cookie
    assert "samesite=lax" in cookie


def test_login_email_is_case_insensitive(client, admin_user):
    r = client.post("/api/auth/login", json={"email": ADMIN_EMAIL.upper(), "password": ADMIN_PASSWORD})
    assert r.status_code == 200


def test_login_wrong_password(client, admin_user):
    r = client.post("/api/auth/login", json={"email": ADMIN_EMAIL, "password": "nope"})
    assert r.status_code == 401
    assert "set-cookie" not in r.headers


def test_login_unknown_user(client):
    r = client.post("/api/auth/login", json={"email": "who@example.com", "password": "whatever"})
    assert r.status_code == 401


def test_me_requires_session(client):
    assert client.get("/api/auth/me").status_code == 401


def test_me_and_logout(admin_client):
    assert admin_client.get("/api/auth/me").json()["email"] == ADMIN_EMAIL
    assert admin_client.post("/api/auth/logout").status_code == 204
    assert admin_client.get("/api/auth/me").status_code == 401


def test_expired_session_rejected(admin_client, db):
    for s in db.query(UserSession):
        s.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
    db.commit()
    assert admin_client.get("/api/auth/me").status_code == 401


def test_change_password(admin_client, client):
    r = admin_client.patch("/api/auth/password", json={"old_password": "wrong", "new_password": "another-password"})
    assert r.status_code == 422
    r = admin_client.patch("/api/auth/password", json={"old_password": ADMIN_PASSWORD, "new_password": "short"})
    assert r.status_code == 422
    r = admin_client.patch(
        "/api/auth/password", json={"old_password": ADMIN_PASSWORD, "new_password": "another-password"}
    )
    assert r.status_code == 204
    # current session still valid
    assert admin_client.get("/api/auth/me").status_code == 200
    admin_client.post("/api/auth/logout")
    bad = admin_client.post("/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert bad.status_code == 401
    ok = admin_client.post("/api/auth/login", json={"email": ADMIN_EMAIL, "password": "another-password"})
    assert ok.status_code == 200


def test_change_password_signs_out_other_sessions(admin_client, client, engine):
    from fastapi.testclient import TestClient

    other = TestClient(admin_client.app, headers={"X-Requested-With": "fetch"})
    assert other.post("/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}).status_code == 200
    r = admin_client.patch(
        "/api/auth/password", json={"old_password": ADMIN_PASSWORD, "new_password": "another-password"}
    )
    assert r.status_code == 204
    assert other.get("/api/auth/me").status_code == 401
    assert admin_client.get("/api/auth/me").status_code == 200


def test_no_public_signup(client):
    r = client.post("/api/auth/signup", json={"email": "x@example.com", "password": "password123"})
    assert r.status_code in (404, 405)


def test_writes_require_csrf_header(admin_client):
    r = admin_client.post("/api/categories", json={"name": "react"}, headers={"X-Requested-With": ""})
    assert r.status_code == 403
