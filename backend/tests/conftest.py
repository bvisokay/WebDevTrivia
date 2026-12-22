from __future__ import annotations

import os

# Must be set before trivia_api is imported: the tests run over plain http.
os.environ.setdefault("TRIVIA_COOKIE_SECURE", "false")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from trivia_api import db as dbmod
from trivia_api.main import create_app
from trivia_api.models import Base, Category, Question, User
from trivia_api.security import hash_password

ADMIN_EMAIL = "admin@example.com"
ADMIN_PASSWORD = "correct-horse-battery"
CSRF = {"X-Requested-With": "fetch"}


@pytest.fixture()
def engine(tmp_path, monkeypatch):
    eng = dbmod.make_engine(f"sqlite:///{tmp_path / 'test.db'}")
    Base.metadata.create_all(eng)
    session_local = sessionmaker(bind=eng, autoflush=False, expire_on_commit=False)
    # The CLI uses dbmod.SessionLocal directly.
    monkeypatch.setattr(dbmod, "SessionLocal", session_local)
    yield eng
    eng.dispose()


@pytest.fixture()
def db(engine):
    with dbmod.SessionLocal() as s:
        yield s


@pytest.fixture()
def client(engine):
    app = create_app()

    def _get_db():
        with dbmod.SessionLocal() as s:
            yield s

    app.dependency_overrides[dbmod.get_db] = _get_db
    with TestClient(app, headers=CSRF) as c:
        yield c


@pytest.fixture()
def admin_user(db):
    user = User(email=ADMIN_EMAIL, password_hash=hash_password(ADMIN_PASSWORD), role="admin")
    db.add(user)
    db.commit()
    return user


@pytest.fixture()
def admin_client(client, admin_user):
    r = client.post("/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    return client


@pytest.fixture()
def sample(db):
    """Two categories: html (3 questions) and css (1 question)."""
    html = Category(name="html")
    css = Category(name="css")
    db.add_all([html, css])
    db.flush()
    for i in range(3):
        db.add(
            Question(
                category_id=html.id,
                question=f"html q{i}",
                correct_answer="right",
                incorrect_answer_1="a",
                incorrect_answer_2="b",
                incorrect_answer_3="c",
            )
        )
    db.add(
        Question(
            category_id=css.id,
            question="css q",
            correct_answer="right",
            incorrect_answer_1="a",
            incorrect_answer_2="b",
            incorrect_answer_3="c",
        )
    )
    db.commit()
    return {"html": html.id, "css": css.id}
