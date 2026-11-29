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
    postgis = db.scalar(text("SELECT postgis_lib_version()"))
    return {"status": "ok", "postgis": postgis}
