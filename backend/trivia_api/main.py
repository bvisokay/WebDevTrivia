"""FastAPI application. Nginx serves the static frontend and proxies /api/ here."""

from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from .routers import auth, categories, questions, support

SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}
CSRF_HEADER = "x-requested-with"


def create_app() -> FastAPI:
    app = FastAPI(title="Web Dev Trivia API", version="2.0.0", docs_url="/api/docs", openapi_url="/api/openapi.json")

    @app.middleware("http")
    async def csrf_guard(request: Request, call_next):
        # Session cookies are SameSite=Lax; additionally require a custom header on writes.
        # Browsers cannot send custom headers cross-origin without a CORS preflight, which we never allow.
        if request.method not in SAFE_METHODS and request.url.path.startswith("/api/"):
            if request.headers.get(CSRF_HEADER) != "fetch":
                return JSONResponse({"detail": "Missing X-Requested-With header"}, status_code=403)
        return await call_next(request)

    @app.get("/api/health", tags=["meta"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(auth.router)
    app.include_router(categories.router)
    app.include_router(questions.router)
    app.include_router(questions.admin)
    app.include_router(support.router)
    return app


app = create_app()
