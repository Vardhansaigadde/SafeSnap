"""Route for POST /api/scam/ocr."""
from fastapi import APIRouter, File, Form, Request, UploadFile

from apps.api.config import AppContainer
from apps.api.models.scam_schemas import OcrResponse
from apps.api.services.scam.ocr_service import run_ocr_on_upload

router = APIRouter()


@router.post("/ocr", response_model=OcrResponse)
async def ocr_screenshot(
    request: Request,
    file: UploadFile = File(...),
    language: str = Form("auto"),
) -> OcrResponse:
    """Extract text from a suspicious screenshot for /api/scam/analyze."""
    container: AppContainer = request.app.state.container
    raw_bytes = await file.read()
    await file.close()
    return run_ocr_on_upload(
        container=container,
        raw_bytes=raw_bytes,
        filename=file.filename or "",
        content_type=file.content_type or "",
        language=language,
    )
