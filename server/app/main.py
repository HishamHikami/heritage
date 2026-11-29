from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.api import auth
from app.api.deps import DbSession
from app.core.config import get_settings

settings = get_settings()
app = FastAPI(title="Riyadh Heritage API", version="0.1.0",
              docs_url=None if settings.environment == "production" else "/docs")

if settings.cors_origins:
    app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins,
                       allow_methods=["*"], allow_headers=["*"])

app.include_router(auth.router)


@app.get("/health", tags=["meta"])
def health(db: DbSession) -> dict:
    backend = db.get_bind().dialect.name
    if backend == "sqlite":
        version = db.scalar(text("SELECT sqlite_version()"))
    else:
        version = db.scalar(text("SELECT version()"))
    return {"status": "ok", "database": backend, "version": version}
