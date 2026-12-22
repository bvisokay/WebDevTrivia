"""Runtime settings, read from environment variables (prefix ``TRIVIA_``)."""

from __future__ import annotations

import os
from dataclasses import dataclass, field


def _bool(name: str, default: bool) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Settings:
    database_url: str = field(
        default_factory=lambda: os.environ.get("TRIVIA_DATABASE_URL", "sqlite:///./data/trivia.db")
    )
    # Secure cookies need HTTPS. Set TRIVIA_COOKIE_SECURE=false only for local http development.
    cookie_secure: bool = field(default_factory=lambda: _bool("TRIVIA_COOKIE_SECURE", True))
    session_days: int = field(default_factory=lambda: int(os.environ.get("TRIVIA_SESSION_DAYS", "14")))
    cookie_name: str = "trivia_session"


settings = Settings()
