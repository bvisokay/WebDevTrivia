from __future__ import annotations

import smtplib

import pytest

from trivia_api import cli, support_email
from trivia_api.models import SupportMessage


@pytest.fixture()
def smtp_env(monkeypatch):
    for name, value in {
        "TRIVIA_SMTP_HOST": "smtp.example.com",
        "TRIVIA_SMTP_USER": "sender@example.com",
        "TRIVIA_SMTP_PASSWORD": "secret",
        "TRIVIA_SUPPORT_TO": "owner@example.com",
    }.items():
        monkeypatch.setenv(name, value)
    monkeypatch.delenv("TRIVIA_SMTP_PORT", raising=False)
    monkeypatch.delenv("TRIVIA_SUPPORT_FROM", raising=False)


@pytest.fixture()
def messages(db):
    for name, status in [("Ada", "pending"), ("Bot", "spam"), ("Old", "sent")]:
        db.add(SupportMessage(name=name, email="x@example.com", message=f"from {name}\nFrom: fake", status=status))
    db.commit()


def _statuses(db):
    db.expire_all()
    return {m.name: m.status for m in db.query(SupportMessage)}


def test_sends_only_pending_once(db, messages, smtp_env, monkeypatch, capsys):
    sent = []
    monkeypatch.setattr(support_email, "_send", lambda config, msg: sent.append(msg))
    cli.main(["email-support"])
    cli.main(["email-support"])
    assert capsys.readouterr().out.splitlines() == ["Emailed 1 new support message", "No new support messages"]
    (msg,) = sent
    assert (msg["To"], msg["From"], msg.get_content_type()) == ("owner@example.com", "sender@example.com", "text/plain")
    assert "From: Ada <x@example.com>\n\n> from Ada\n> From: fake\n" in msg.get_content()
    assert "Bot" not in msg.get_content()
    assert _statuses(db) == {"Ada": "sent", "Bot": "spam", "Old": "sent"}


def test_failed_send_keeps_messages_pending(db, messages, smtp_env, monkeypatch):
    def fail(config, msg):
        raise smtplib.SMTPServerDisconnected("gone")

    monkeypatch.setattr(support_email, "_send", fail)
    with pytest.raises(smtplib.SMTPServerDisconnected):
        cli.main(["email-support"])
    assert _statuses(db)["Ada"] == "pending"


def test_dry_run_needs_no_smtp_settings(db, messages, monkeypatch, capsys):
    monkeypatch.delenv("TRIVIA_SMTP_HOST", raising=False)
    cli.main(["email-support", "--dry-run"])
    assert "> from Ada" in capsys.readouterr().out
    assert _statuses(db)["Ada"] == "pending"


def test_missing_settings_are_named(engine, smtp_env, monkeypatch):
    monkeypatch.delenv("TRIVIA_SMTP_PASSWORD")
    with pytest.raises(SystemExit, match="TRIVIA_SMTP_PASSWORD"):
        cli.main(["email-support"])


@pytest.mark.parametrize(
    ("port", "expected"), [("465", ["ssl", "login", "send"]), ("587", ["starttls", "login", "send"])]
)
def test_login_only_happens_over_tls(smtp_env, monkeypatch, port, expected):
    calls = []

    class FakeSMTP:
        def __init__(self, *args, context=None, **kwargs):
            if context:
                calls.append("ssl")

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return None

        def starttls(self, context):
            assert context.check_hostname
            calls.append("starttls")

        def login(self, *args):
            calls.append("login")

        def send_message(self, msg):
            calls.append("send")

    monkeypatch.setattr(smtplib, "SMTP", FakeSMTP)
    monkeypatch.setattr(smtplib, "SMTP_SSL", FakeSMTP)
    monkeypatch.setenv("TRIVIA_SMTP_PORT", port)
    support_email._send(support_email.SmtpConfig.from_env(), support_email.EmailMessage())
    assert calls == expected
