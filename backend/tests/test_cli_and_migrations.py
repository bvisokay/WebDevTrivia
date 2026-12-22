from __future__ import annotations

import io

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect

from trivia_api import cli
from trivia_api.cli import BACKEND_DIR
from trivia_api.models import Base, Category, Question, User
from trivia_api.security import verify_password


def test_migrations_match_models(tmp_path):
    url = f"sqlite:///{tmp_path / 'migrated.db'}"
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.attributes["database_url"] = url
    cfg.attributes["configure_logger"] = False
    command.upgrade(cfg, "head")
    insp = inspect(create_engine(url))
    tables = set(insp.get_table_names()) - {"alembic_version"}
    assert tables == set(Base.metadata.tables)
    for name, table in Base.metadata.tables.items():
        assert {c["name"] for c in insp.get_columns(name)} == {c.name for c in table.columns}
    command.downgrade(cfg, "base")


def test_create_admin_and_set_password(engine, db, monkeypatch):
    monkeypatch.setattr("sys.stdin", io.StringIO("first-password\n"))
    cli.main(["create-admin", "Boss@Example.com", "--password-stdin"])
    user = db.query(User).one()
    assert user.email == "boss@example.com" and user.role == "admin"
    assert verify_password("first-password", user.password_hash)

    monkeypatch.setattr("sys.stdin", io.StringIO("first-password\n"))
    with pytest.raises(SystemExit):
        cli.main(["create-admin", "boss@example.com", "--password-stdin"])

    monkeypatch.setattr("sys.stdin", io.StringIO("second-password\n"))
    cli.main(["set-password", "boss@example.com", "--password-stdin"])
    db.expire_all()
    assert verify_password("second-password", db.query(User).one().password_hash)


def test_create_admin_rejects_short_password(engine, monkeypatch):
    monkeypatch.setattr("sys.stdin", io.StringIO("short\n"))
    with pytest.raises(SystemExit):
        cli.main(["create-admin", "boss@example.com", "--password-stdin"])


def test_seed_is_idempotent(engine, db, capsys):
    cli.main(["seed"])
    n_cats, n_qs = db.query(Category).count(), db.query(Question).count()
    assert n_cats >= 3 and n_qs >= 10
    cli.main(["seed"])
    assert db.query(Question).count() == n_qs
    assert "skipping" in capsys.readouterr().out


def test_import_csv_rejects_bad_rows_without_writing(engine, db, tmp_path):
    p = tmp_path / "q.csv"
    p.write_text(
        "category,question,correct_answer,incorrect_answer_1,incorrect_answer_2,incorrect_answer_3\n"
        "react,Good?,yes,no,maybe,never\n"
        "react,Bad?,same,same,b,c\n"
    )
    with pytest.raises(SystemExit):
        cli.main(["import-csv", str(p)])
    assert db.query(Question).count() == 0
