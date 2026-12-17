"""Route for GET /api/photo/jobs/{job_id}."""
from fastapi import APIRouter, Request

from apps.api.config import AppContainer
from apps.api.models.photo_schemas import JobStatusResponse
from apps.api.services.scam.ocr_service import ApiServiceError

router = APIRouter()


@router.get("/jobs/{job_id}", response_model=JobStatusResponse)
def get_job(job_id: str, request: Request) -> JobStatusResponse:
    """Return job status and optional Protection Report."""
    container: AppContainer = request.app.state.container
    record = container.job_store.get_job(job_id)
    if record is None:
        raise ApiServiceError(404, "job_not_found", f"Job '{job_id}' was not found.")
    return record
