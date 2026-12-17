"""Shared API models."""
from pydantic import BaseModel


class ErrorResponse(BaseModel):
    """Unified JSON error payload returned for all API errors."""

    error: str
    message: str


class HealthResponse(BaseModel):
    """Response returned by GET /api/health."""

    ok: bool
    service: str = "SafeSnap API"
    use_mock_worker: bool = True
