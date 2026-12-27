# Web Dev Trivia API

FastAPI + SQLAlchemy 2 + SQLite. Players are anonymous. Only admins sign in, and only admins can change data.

## Configuration

Environment variables (see `trivia_api/config.py`):

| Variable | Default | |
|---|---|---|
| `TRIVIA_DATABASE_URL` | `sqlite:///./data/trivia.db` | SQLite file (relative to the working dir) |
| `TRIVIA_COOKIE_SECURE` | `true` | Set `false` for local http only |
| `TRIVIA_SESSION_DAYS` | `14` | Session lifetime |

## Admin CLI

```bash
trivia-admin migrate                      # create/upgrade schema (Alembic)
trivia-admin create-admin EMAIL           # prompts for a password (min 8 chars)
trivia-admin set-password EMAIL           # also signs out that user's sessions
trivia-admin list-users | delete-user EMAIL
trivia-admin seed [--force]               # starter questions from trivia_api/seed_questions.csv
trivia-admin import-csv FILE.csv...       # same format as the UI's Export; all rows validated first
```

`--password-stdin` reads the password from stdin, for scripts.

## Question packs

`question_packs/` holds one CSV per category. Load them from the host, from this directory:

```bash
trivia-admin import-csv question_packs/*.csv
```

or upload them one at a time on the admin Import page (`/manage/import`).

Imports only add. A question whose exact text is already in the same category is skipped, so you can append rows to a pack and import it again. This also means:

- Changing the answers in a CSV does not update a question that is already in the database. Edit it on the manage page.
- Changing the question text, in the CSV or on the manage page, makes the next import add the CSV version as a new question.
- A question you deleted comes back on the next import unless you also remove it from the CSV.

Limits: 250 characters per question, 100 per answer, 100 rows per upload on the admin page, and category names of 3 to 40 characters (hence `it-fundamentals`). Questions show as a single line of text, so write code samples on one line.

## API

Interactive docs: `/api/docs`.

| Method | Path | Auth | |
|---|---|---|---|
| GET | `/api/health` | | |
| POST | `/api/auth/login` | | `{email, password}` → sets `trivia_session` cookie |
| POST | `/api/auth/logout` | | |
| GET | `/api/auth/me` | user | 401 if not signed in |
| PATCH | `/api/auth/password` | user | `{old_password, new_password}` |
| GET | `/api/categories` | | `[{id, name, question_count}]` |
| POST / PATCH `{id}` / DELETE `{id}` | `/api/categories` | admin | delete also deletes the category's questions |
| GET | `/api/quiz?amount=5&category_id=` | | random sample, `amount` 1–50 |
| GET / POST | `/api/questions` | admin | |
| PATCH / DELETE | `/api/questions/{id}` | admin | |
| POST | `/api/questions/import` | admin | `{rows: [...]}`, ≤100 rows, all-or-nothing, creates missing categories, skips existing questions |
| POST | `/api/support` | | `{name, email, message}` |

**Security model.**
- Sessions live on the server. The cookie holds a random token, and the database stores only its SHA-256 hash. The cookie is `HttpOnly`, `SameSite=Lax`, and `Secure` in production.
- Every non-GET `/api/*` request must send `X-Requested-With: fetch`. Combined with SameSite this blocks CSRF, because a cross-site page cannot set a custom header without a CORS preflight, and the API never allows one.
- There is no public signup. Admins are created with the CLI.
- Nginx rate-limits `/api/auth/login`.

## Schema changes

Edit `trivia_api/models.py`, then run:

```bash
TRIVIA_DATABASE_URL=sqlite:///./data/trivia.db .venv/bin/alembic revision --autogenerate -m "describe change"
```

Review the generated file in `trivia_api/migrations/versions/`. `alembic check` confirms the models and migrations agree.
