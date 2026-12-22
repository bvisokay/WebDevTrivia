from __future__ import annotations

from logging.config import fileConfig

from alembic import context

from trivia_api.db import engine as app_engine
from trivia_api.db import make_engine
from trivia_api.models import Base

config = context.config
if config.config_file_name is not None and config.attributes.get("configure_logger", True):  # alembic CLI only
    fileConfig(config.config_file_name, disable_existing_loggers=False)

target_metadata = Base.metadata


def render_item(type_, obj, autogen_context):
    if type_ == "type" and type(obj).__name__ == "UTCDateTime":
        return "sa.DateTime()"
    return False


def run_migrations_offline() -> None:
    context.configure(
        url=str(app_engine.url), target_metadata=target_metadata, literal_binds=True, render_as_batch=True
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    # Tests may pass a URL explicitly; otherwise use the app's configured engine.
    url = config.attributes.get("database_url")
    engine = make_engine(url) if url else app_engine
    with engine.connect() as connection:
        context.configure(
            connection=connection, target_metadata=target_metadata, render_as_batch=True, render_item=render_item
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
