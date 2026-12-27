"""Email new support messages through an authenticated SMTP provider (``trivia-admin email-support``)."""

from __future__ import annotations

import os
import smtplib
import ssl
from dataclasses import dataclass, field
from email.message import EmailMessage

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from .models import SupportMessage

IMPLICIT_TLS_PORT = 465


class SmtpConfigError(Exception):
    pass


@dataclass(frozen=True)
class SmtpConfig:
    host: str
    port: int
    user: str
    password: str = field(repr=False)
    sender: str
    recipient: str

    @classmethod
    def from_env(cls) -> SmtpConfig:
        required = ("TRIVIA_SMTP_HOST", "TRIVIA_SMTP_USER", "TRIVIA_SMTP_PASSWORD", "TRIVIA_SUPPORT_TO")
        missing = [name for name in required if not os.environ.get(name)]
        if missing:
            raise SmtpConfigError(f"Not set: {', '.join(missing)}")
        host, user, password, recipient = (os.environ[name] for name in required)
        try:
            port = int(os.environ.get("TRIVIA_SMTP_PORT") or IMPLICIT_TLS_PORT)
        except ValueError:
            raise SmtpConfigError("TRIVIA_SMTP_PORT must be a number") from None
        return cls(host, port, user, password, os.environ.get("TRIVIA_SUPPORT_FROM") or user, recipient)


def build_digest(messages: list[SupportMessage]) -> str:
    """Plain text, so nothing a visitor typed can run or load. Quoted, so it cannot pose as another entry."""
    parts = []
    for m in messages:
        quoted = "\n".join(f"> {line}" for line in m.message.splitlines())
        admin = " (signed-in admin)" if m.from_logged_in_user else ""
        parts.append(f"#{m.id}  {m.created_at:%Y-%m-%d %H:%M} UTC{admin}\nFrom: {m.name} <{m.email}>\n\n{quoted}\n")
    return "\n".join(parts)


def _send(config: SmtpConfig, msg: EmailMessage) -> None:
    # The default context verifies the server's certificate and hostname. The password is never sent unencrypted.
    context = ssl.create_default_context()
    if config.port == IMPLICIT_TLS_PORT:
        smtp = smtplib.SMTP_SSL(config.host, config.port, timeout=30, context=context)
    else:
        smtp = smtplib.SMTP(config.host, config.port, timeout=30)
    with smtp:
        if config.port != IMPLICIT_TLS_PORT:
            smtp.starttls(context=context)
        smtp.login(config.user, config.password)
        smtp.send_message(msg)


def send_pending(db: Session, *, dry_run: bool = False) -> str:
    """Send all pending messages as one email and return a summary.

    Rows are marked only after the server accepts the email, so a failure means a retry on the next run.
    """
    messages = list(
        db.scalars(select(SupportMessage).where(SupportMessage.status == "pending").order_by(SupportMessage.id))
    )
    db.rollback()  # end the read transaction; do not hold it open while talking to the mail server
    if dry_run:
        return build_digest(messages) if messages else "No new support messages"

    config = SmtpConfig.from_env()  # before the empty check, so a bad setup shows up on the first run
    if not messages:
        return "No new support messages"

    count = f"{len(messages)} new support message{'' if len(messages) == 1 else 's'}"
    msg = EmailMessage()
    msg["Subject"] = f"WebDev Trivia: {count}"
    msg["From"] = config.sender
    msg["To"] = config.recipient
    msg.set_content(build_digest(messages))
    ids = [m.id for m in messages]
    _send(config, msg)
    db.execute(update(SupportMessage).where(SupportMessage.id.in_(ids)).values(status="sent"))
    db.commit()
    return f"Emailed {count}"
