"""Health check router."""
from fastapi import APIRouter, Request

from apps.api.models.common import HealthResponse

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health(request: Request) -> HealthResponse:
    """Return service health and worker mode."""
    container = request.app.state.container
    return HealthResponse(
        ok=True,
        service="SafeSnap API",
        use_mock_worker=container.settings.use_mock_worker,
    )
