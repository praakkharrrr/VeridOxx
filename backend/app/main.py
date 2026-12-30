from contextlib import asynccontextmanager
import logging
import os

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import settings
from .database import init_db
from .routers import (
    analytics,
    auth,
    billing,
    certificates,
    emails,
    events,
    generation,
    orgs,
    participants,
    templates,
    verify,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("owliflow")

_sentry_dsn = os.getenv("SENTRY_DSN", "").strip()
if _sentry_dsn:
    try:
        import sentry_sdk

        sentry_sdk.init(dsn=_sentry_dsn, environment=settings.app_env, traces_sample_rate=0.1)
        logger.info("Sentry monitoring enabled")
    except Exception as _exc:
        logger.warning("Sentry DSN set but SDK init skipped: %s", _exc)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    logger.info("Owliflow API initialized (env=%s)", settings.app_env)
    yield


app = FastAPI(
    title="Owliflow API",
    description="Certificate Automation. Simplified.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-CSRF-Token", "X-Organization-Id"],
)


@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    return response


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, exc: Exception):
    logger.exception("Unhandled error: %s", exc)
    return JSONResponse(status_code=500, content={"detail": "Internal server error."})


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": "owliflow-api",
        "email_configured": settings.email_configured,
        "storage_backend": settings.storage_backend,
    }


app.include_router(auth.router)
app.include_router(orgs.router)
app.include_router(events.router)
app.include_router(participants.router)
app.include_router(templates.router)
app.include_router(generation.router)
app.include_router(certificates.router)
app.include_router(verify.router)
app.include_router(emails.router)
app.include_router(analytics.router)
app.include_router(billing.router)
