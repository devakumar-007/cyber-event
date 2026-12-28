from fastapi import APIRouter, status
from fastapi.responses import JSONResponse

from app.core.database import check_database_connection

router = APIRouter(prefix="/api", tags=["Health"])


@router.get(
    "/health",
    summary="Check API and MySQL database health",
    responses={
        200: {"description": "API and database are reachable"},
        503: {"description": "API is running but database is unreachable"},
    },
)
def health_check() -> JSONResponse:
    """Verify server responsiveness and live MySQL connectivity."""
    if check_database_connection():
        return JSONResponse(
            status_code=status.HTTP_200_OK,
            content={"status": "healthy", "database": "connected"},
        )
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={"status": "degraded", "database": "disconnected"},
    )
