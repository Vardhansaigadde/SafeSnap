"""Route for POST /api/scam/transcribe."""
from fastapi import APIRouter, File, Form, Request, UploadFile

from apps.api.config import AppContainer
from apps.api.models.scam_schemas import TranscribeResponse
from apps.api.services.scam.stt_service import run_stt_on_upload

router = APIRouter()


@router.post("/transcribe", response_model=TranscribeResponse)
async def transcribe_recording(
    request: Request,
    file: UploadFile = File(...),
    language: str = Form("auto"),
) -> TranscribeResponse:
    """Transcribe a call recording into text for /api/scam/analyze."""
    container: AppContainer = request.app.state.container
    raw_bytes = await file.read()
    await file.close()
    return run_stt_on_upload(
        container=container,
        raw_bytes=raw_bytes,
        filename=file.filename or "",
        content_type=file.content_type or "",
        language=language,
    )
