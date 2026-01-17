from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.core.config import settings
from app.core.scheduler import create_scheduler

from app.api.routes import auth as auth_router
from app.api.routes import connectors as connectors_router
from app.api.routes import llm as llm_router
from app.api.routes import voice as voice_router
from app.api.routes import sync as sync_router
from app.api.routes import digest as digest_router
from app.api.routes import chat as chat_router


def create_app() -> FastAPI:
    app = FastAPI(title="Jarviss API", version="0.1.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_allow_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Minimal session middleware for OAuth state
    app.add_middleware(SessionMiddleware, secret_key=(settings.google_client_secret or "dev-secret"))

    app.include_router(auth_router.router, prefix="/auth", tags=["auth"])
    app.include_router(connectors_router.router, prefix="/connectors", tags=["connectors"])
    app.include_router(llm_router.router, prefix="/llm", tags=["llm"])
    app.include_router(voice_router.router, prefix="/voice", tags=["voice"])
    app.include_router(sync_router.router, prefix="/sync", tags=["sync"])
    app.include_router(digest_router.router, prefix="/digest", tags=["digest"])
    app.include_router(chat_router.router, prefix="/chat", tags=["chat"])

    # Mount static files for serving audio files
    app.mount("/tmp", StaticFiles(directory="/tmp"), name="tmp")

    scheduler = create_scheduler()

    @app.on_event("startup")
    async def on_startup() -> None:
        scheduler.start()

    @app.on_event("shutdown")
    async def on_shutdown() -> None:
        scheduler.shutdown(wait=False)

    @app.get("/health")
    async def health() -> dict:
        return {"status": "ok"}

    return app


app = create_app()


