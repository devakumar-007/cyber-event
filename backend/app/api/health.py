"""Compatibility shim re-exporting the Phase 4 health router."""

from app.routers.health import router

__all__ = ["router"]
