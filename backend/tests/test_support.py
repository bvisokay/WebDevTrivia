from __future__ import annotations

import pytest

from trivia_api.models import SupportMessage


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
