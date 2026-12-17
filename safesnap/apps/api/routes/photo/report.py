"""Route for GET /api/photo/report/{job_id}."""
from fastapi import APIRouter, Request

from apps.api.config import AppContainer
from apps.api.models.photo_schemas import ReportSchema
from apps.api.services.scam.ocr_service import ApiServiceError

router = APIRouter()


@router.get("/report/{job_id}", response_model=ReportSchema)
def get_report(job_id: str, request: Request) -> ReportSchema:
    """Return the completed Protection Report directly for a finished job."""
    container: AppContainer = request.app.state.container
    record = container.job_store.get_job(job_id)
    if record is None:
        raise ApiServiceError(404, "job_not_found", f"Job '{job_id}' was not found.")
    if record.status == "failed":
        raise ApiServiceError(500, "job_failed", record.error or "Protection job failed.")
    if record.status != "done" or record.report is None:
        raise ApiServiceError(409, "job_not_ready", f"Job '{job_id}' is still {record.status}.")
    return record.report
