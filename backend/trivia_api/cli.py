"""Admin CLI: ``trivia-admin <command>`` (or ``python -m trivia_api.cli``)."""

from __future__ import annotations

import argparse
import csv
import getpass
import sys
from pathlib import Path

from pydantic import ValidationError
from sqlalchemy import func, select

from . import db as dbmod
from .models import Category, User
from .schemas import IMPORT_MAX_ROWS, ImportIn, ImportRow
from .security import MIN_PASSWORD_LENGTH, hash_password

PACKAGE_DIR = Path(__file__).resolve().parent
SEED_CSV = PACKAGE_DIR / "seed_questions.csv"
MIGRATIONS_DIR = PACKAGE_DIR / "migrations"


def _read_password(args: argparse.Namespace) -> str:
    if args.password_stdin:
        pw = sys.stdin.readline().rstrip("\n")
    else:
        pw = getpass.getpass("Password: ")
        if pw != getpass.getpass("Confirm password: "):
            sys.exit("Passwords do not match")
    if len(pw) < MIN_PASSWORD_LENGTH:
        sys.exit(f"Password must be at least {MIN_PASSWORD_LENGTH} characters")
    return pw


def alembic_config(database_url: str | None = None):
    """Alembic config that works from an installed package (no alembic.ini needed)."""
    from alembic.config import Config

    cfg = Config()
    cfg.set_main_option("script_location", str(MIGRATIONS_DIR))
    cfg.attributes["configure_logger"] = False
    if database_url:
        cfg.attributes["database_url"] = database_url
    return cfg


def cmd_migrate(_args: argparse.Namespace) -> None:
    from alembic import command

    command.upgrade(alembic_config(), "head")
    print("Database is up to date")


def cmd_create_admin(args: argparse.Namespace) -> None:
    email = args.email.strip().lower()
    with dbmod.SessionLocal() as db:
        if db.scalar(select(User).where(User.email == email)):
            sys.exit(f"User {email} already exists (use set-password to change the password)")
        db.add(User(email=email, password_hash=hash_password(_read_password(args)), role="admin"))
        db.commit()
    print(f"Created admin {email}")


def cmd_set_password(args: argparse.Namespace) -> None:
    from .security import delete_user_sessions

    email = args.email.strip().lower()
    with dbmod.SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == email))
        if user is None:
            sys.exit(f"No user {email}")
        user.password_hash = hash_password(_read_password(args))
        delete_user_sessions(db, user.id)
        db.commit()
    print(f"Password updated for {email}; existing sessions signed out")


def cmd_delete_user(args: argparse.Namespace) -> None:
    email = args.email.strip().lower()
    with dbmod.SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == email))
        if user is None:
            sys.exit(f"No user {email}")
        db.delete(user)
        db.commit()
    print(f"Deleted {email}")


def cmd_list_users(_args: argparse.Namespace) -> None:
    with dbmod.SessionLocal() as db:
        for u in db.scalars(select(User).order_by(User.email)):
            print(f"{u.id}\t{u.email}\t{u.role}")


def _import(*paths: Path | str) -> None:
    from .routers.questions import import_rows

    # Validate everything first so a bad row never leaves a partial import behind.
    parsed: list[ImportRow] = []
    for path in paths:
        for i, r in enumerate(_read_csv(path), start=1):
            try:
                parsed.append(ImportRow(**r))
            except ValidationError as e:
                sys.exit(f"{path}: row {i} is invalid: {e}")

    total = skipped = 0
    with dbmod.SessionLocal() as db:
        for start in range(0, len(parsed), IMPORT_MAX_ROWS):
            result = import_rows(db, ImportIn(rows=parsed[start : start + IMPORT_MAX_ROWS]))
            total += result.imported
            skipped += result.skipped
            for name in result.categories_created:
                print(f"Created category {name}")
    print(f"Imported {total} questions" + (f", skipped {skipped} already present" if skipped else ""))


def _read_csv(path: Path | str) -> list[dict[str, str]]:
    with open(path, newline="", encoding="utf-8-sig") as fh:
        rows = [r for r in csv.DictReader(fh) if any((v or "").strip() for v in r.values())]
    if not rows:
        sys.exit(f"{path}: CSV has no rows")
    return rows


def cmd_seed(args: argparse.Namespace) -> None:
    with dbmod.SessionLocal() as db:
        if not args.force and db.scalar(select(func.count(Category.id))):
            print("Database already has categories; skipping seed (use --force to add anyway)")
            return
    _import(SEED_CSV)


def cmd_import_csv(args: argparse.Namespace) -> None:
    _import(*args.paths)


def cmd_email_support(args: argparse.Namespace) -> None:
    from .support_email import SmtpConfigError, send_pending

    try:
        with dbmod.SessionLocal() as db:
            print(send_pending(db, dry_run=args.dry_run))
    except SmtpConfigError as e:
        sys.exit(str(e))


def main(argv: list[str] | None = None) -> None:
    p = argparse.ArgumentParser(prog="trivia-admin", description="Web Dev Trivia admin tasks")
    sub = p.add_subparsers(dest="cmd", required=True)

    sub.add_parser("migrate", help="Create/upgrade the database schema").set_defaults(fn=cmd_migrate)

    for name, fn, helptext in [
        ("create-admin", cmd_create_admin, "Create an admin user"),
        ("set-password", cmd_set_password, "Reset a user's password"),
    ]:
        sp = sub.add_parser(name, help=helptext)
        sp.add_argument("email")
        sp.add_argument("--password-stdin", action="store_true", help="Read the password from stdin")
        sp.set_defaults(fn=fn)

    sp = sub.add_parser("delete-user", help="Delete a user")
    sp.add_argument("email")
    sp.set_defaults(fn=cmd_delete_user)

    sub.add_parser("list-users", help="List users").set_defaults(fn=cmd_list_users)

    sp = sub.add_parser("seed", help="Load the starter questions")
    sp.add_argument("--force", action="store_true")
    sp.set_defaults(fn=cmd_seed)

    sp = sub.add_parser("import-csv", help="Add questions from CSV files in the export format")
    sp.add_argument("paths", nargs="+", metavar="FILE.csv")
    sp.set_defaults(fn=cmd_import_csv)

    sp = sub.add_parser("email-support", help="Email new support messages and mark them as sent")
    sp.add_argument("--dry-run", action="store_true", help="Print new messages without sending or marking them")
    sp.set_defaults(fn=cmd_email_support)

    args = p.parse_args(argv)
    args.fn(args)


if __name__ == "__main__":
    main()
