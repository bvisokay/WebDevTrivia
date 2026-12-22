# Project - Web Dev Trivia

:bulb: Users can test their knowledge by answering multiple-choice trivia questions across multiple categories

## Tech Stack (v2)

- **Frontend** (`frontend/`): Vite, React 19, TypeScript, React Router, styled-components 6, Vitest
- **Backend** (`backend/`): FastAPI, SQLAlchemy 2, Alembic, SQLite, argon2 password hashing, pytest
- **Deploy** (`deploy/`): Nginx serves the static build and proxies `/api/` to uvicorn (systemd), on Rocky Linux 10

v1 (Next.js + MongoDB + NextAuth) lives in git history on `main` before the v2 merge.

## Local development

Requires Python 3.10+ and Node 20+.

```bash
# API on http://127.0.0.1:8000 (docs at /api/docs)
cd backend
python3 -m venv .venv && .venv/bin/pip install -e '.[dev]'
export TRIVIA_COOKIE_SECURE=false          # plain http in dev
.venv/bin/trivia-admin migrate
.venv/bin/trivia-admin seed                # a few starter questions
.venv/bin/trivia-admin create-admin you@example.com
.venv/bin/uvicorn trivia_api.main:app --reload

# UI on http://localhost:5173 (proxies /api to :8000)
cd frontend
npm install
npm run dev
```

Checks: `cd backend && .venv/bin/pytest && .venv/bin/ruff check .` and `cd frontend && npm run lint && npm run typecheck && npm test`.

See [backend/README.md](backend/README.md) for the API and admin CLI, and [deploy/README.md](deploy/README.md) for the server setup.

## Goals

- Answer random questions to test knowledge
- Ability to set questions by category
- Ability to select the number of questions
- Admin users able to import/export questions (CSV)
- Full CRUD access for admin users (categories and questions)
- Open API endpoints to get random questions and categories (`GET /api/quiz`, `GET /api/categories`)
- Trivia questions stored in a database
- Receive feedback if a question is incorrect

## Supported Type of Questions

- :grey_question: Multiple choice

## Properties of a Question

- question
- all answers
- correct answer
- type
- difficulty
- category
- author
- created-date
- modified-date
- id

## Properties of a Question Set

- category
- difficulty
- type
- number of questions
- results

## API Endpoints :globe_with_meridians:

**Random set of questions**

[https://web-dev-trivia.vercel.app/api/questions](https://web-dev-trivia.vercel.app/api/questions)

---

**Specific amount of questions**

[https://web-dev-trivia.vercel.app/api/questions?amount=6](https://web-dev-trivia.vercel.app/api/questions?amount=6)

---

**See available categories**

[https://web-dev-trivia.vercel.app/api/categories](https://web-dev-trivia.vercel.app/api/categories)

---

**Questions from specific category**

[https://web-dev-trivia.vercel.app/api/questions?category=git](https://web-dev-trivia.vercel.app/api/questions?category=git&amount=6)

---

**Specific amount of questions from specific category**

[https://web-dev-trivia.vercel.app/api/questions?category=git](https://web-dev-trivia.vercel.app/api/questions?category=git&amount=6)
