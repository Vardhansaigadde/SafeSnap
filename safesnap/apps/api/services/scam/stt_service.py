"""Speech-to-text service wrapper with upload validation and timed deletion."""
from pathlib import Path
import uuid

from apps.api.config import AppContainer
from apps.api.models.scam_schemas import TranscribeResponse
from apps.api.services.scam.ocr_service import ApiServiceError
from packages.scam.stt import SttEngineUnavailableError, transcribe_audio

_ALLOWED_AUDIO_EXTS = {".wav", ".mp3", ".m4a", ".ogg", ".webm"}


def run_stt_on_upload(
    container: AppContainer,
    raw_bytes: bytes,
    filename: str,
    content_type: str,
    language: str = "auto",
) -> TranscribeResponse:
    """Validate audio upload, transcribe speech to text, and schedule upload deletion."""
    if not raw_bytes:
        raise ApiServiceError(400, "empty_upload", "Uploaded audio file is empty.")
    if len(raw_bytes) > container.settings.max_upload_bytes:
        raise ApiServiceError(
            413,
            "file_too_large",
            f"File exceeds maximum limit of {container.settings.max_upload_mb} MB.",
        )

    suffix = Path(filename or "recording.wav").suffix.lower()
    if suffix not in _ALLOWED_AUDIO_EXTS or (
        content_type and content_type.lower() not in container.settings.allowed_audio_types
    ):
        raise ApiServiceError(
            415,
            "unsupported_media_type",
            "Only wav, mp3, m4a, ogg, and webm audio files are supported.",
        )

    temp_path = container.uploads_dir / f"stt_{uuid.uuid4().hex[:12]}{suffix}"
    try:
        temp_path.write_bytes(raw_bytes)
        result = transcribe_audio(
            temp_path,
            language=language,
            use_mock_fallback=container.settings.use_mock_worker,
        )
        return TranscribeResponse(
            text=result.text,
            language=result.language,
            engine=result.engine,
            is_mock=result.is_mock,
        )
    except SttEngineUnavailableError as exc:
        raise ApiServiceError(503, "stt_unavailable", str(exc)) from exc
    finally:
        container.cleanup.schedule_delete(temp_path)
