import logging

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.routers import (
    account,
    admin_analytics,
    admin_audit,
    admin_awareness,
    admin_quiz,
    admin_scam_reports,
    admin_users,
    alerts,
    assistant,
    auth,
    awareness,
    community,
    evidence,
    health,
    learning,
    phone_reports,
    quiz,
    scam_reports,
    scanners,
    url_analysis,
    users,
)

logger = logging.getLogger(__name__)

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "REST API for the Cybercrime Awareness and Online Scam Prevention Platform "
        "(Phase 5: JWT Authentication, bcrypt Hashing, and Role-Based Access Control).\n\n"
        "Automated URL threat detection will be added in Phase 6."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(
    request: Request, exc: Exception
) -> JSONResponse:
    """Prevent internal stack traces or credentials from leaking to API clients."""
    logger.exception(
        "Unhandled error processing %s %s: %s",
        request.method,
        request.url.path,
        exc.__class__.__name__,
    )
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal server error occurred."},
    )


app.include_router(health.router)
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(account.router)
app.include_router(awareness.router)
app.include_router(learning.router)
app.include_router(alerts.router)
app.include_router(phone_reports.router)
app.include_router(community.router)
app.include_router(scanners.router)
app.include_router(assistant.router)
app.include_router(admin_awareness.router)
app.include_router(admin_analytics.router)
app.include_router(admin_audit.router)
app.include_router(admin_users.router)
app.include_router(admin_quiz.router)
app.include_router(scam_reports.router)
app.include_router(evidence.router)
app.include_router(admin_scam_reports.router)
app.include_router(quiz.router)
app.include_router(url_analysis.router)


@app.get("/", tags=["Root"], summary="API welcome endpoint")
def root() -> dict[str, str]:
    return {
        "message": f"Welcome to the {settings.APP_NAME} API",
        "health_endpoint": "/api/health",
        "docs": "/docs",
    }
