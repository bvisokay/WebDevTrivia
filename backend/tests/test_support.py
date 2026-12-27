from __future__ import annotations

import json
from datetime import timedelta

import pytest

from trivia_api.models import SupportMessage, utcnow
from trivia_api.routers import support


def test_support_message_stored(client, db):
    r = client.post("/api/support", json={"name": " Ada ", "email": "ada@example.com", "message": " Hi "})
    assert r.status_code == 201
    msg = db.query(SupportMessage).one()
    assert (msg.name, msg.message, msg.status, msg.from_logged_in_user) == ("Ada", "Hi", "pending", False)


def test_support_marks_logged_in(admin_client, db):
    admin_client.post("/api/support", json={"name": "Admin", "email": "a@example.com", "message": "x"})
    assert db.query(SupportMessage).one().from_logged_in_user is True


@pytest.mark.parametrize(
    "body",
    [
        {"name": "", "email": "ada@example.com", "message": "hi"},
        {"name": "Ada", "email": "not-an-email", "message": "hi"},
        {"name": "Ada", "email": "ada@example.com", "message": ""},
        {"name": "x" * 51, "email": "ada@example.com", "message": "hi"},
        {"name": "Ada", "email": "ada@example.com", "message": "x" * 1001},
        {"name": 5, "email": "ada@example.com", "message": "hi"},
    ],
)
def test_support_validation(client, body):
    assert client.post("/api/support", json=body).status_code == 422


def _body(**overrides):
    return {"name": "Ada", "email": "ada@example.com", "message": "hi", **overrides}


def test_support_removes_control_characters(client, db):
    body = _body(name="Ada\r\nBcc: x@example.com\u202e", message="a\x00\x1b[31mb\r\n\tc\u2066")
    assert client.post("/api/support", json=body).status_code == 201
    msg = db.query(SupportMessage).one()
    assert (msg.name, msg.message) == ("Ada Bcc: x@example.com", "a[31mb\n\tc")


def test_support_keeps_html_sql_and_unicode_as_text(client, db):
    text = "<script>alert(1)</script> '); DROP TABLE users;-- Zoë 👩‍💻"
    assert client.post("/api/support", json=_body(message=text)).status_code == 201
    assert db.query(SupportMessage).one().message == text


@pytest.mark.parametrize(
    ("field", "value", "status"),
    [
        ("message", r"x\ud800", 201),
        ("email", r"a\ud800@example.com", 422),
        ("email", r"a@example.com\r\nBcc: b@example.com", 422),
        ("name", r"\u0000\u0000\u0000", 422),
        ("message", r"\u0000 \n", 422),
    ],
)
def test_support_handles_malformed_text(client, field, value, status):
    raw = json.dumps(_body(**{field: "@@"})).replace("@@", value)
    r = client.post("/api/support", content=raw, headers={"Content-Type": "application/json"})
    assert r.status_code == status


def test_support_honeypot_is_kept_as_spam(client, db):
    r = client.post("/api/support", json=_body(fax="555-0100"))
    assert (r.status_code, r.json()) == (201, {"status": "received"})
    assert db.query(SupportMessage).one().status == "spam"


def test_support_daily_cap(client, db, monkeypatch):
    monkeypatch.setattr(support, "MAX_PER_DAY", 2)
    old = SupportMessage(name="Old", email="o@example.com", message="x", created_at=utcnow() - timedelta(days=2))
    db.add(old)
    db.commit()
    codes = [client.post("/api/support", json=_body()).status_code for _ in range(3)]
    assert codes == [201, 201, 429]
    assert db.query(SupportMessage).count() == 3
