"""Screenshot OCR service wrapper with timed upload deletion."""
from pathlib import Path
import uuid

from PIL import Image, UnidentifiedImageError

from apps.api.config import AppContainer
from apps.api.models.scam_schemas import OcrResponse
from packages.scam.ocr import OcrEngineUnavailableError, extract_text_from_image


class ApiServiceError(Exception):
    """Structured error mapped to {error, message} JSON responses."""

    def __init__(self, status_code: int, error: str, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.error = error
        self.message = message


def run_ocr_on_upload(
    container: AppContainer,
    raw_bytes: bytes,
    filename: str,
    content_type: str,
    language: str = "auto",
) -> OcrResponse:
    """Validate screenshot upload, run OCR, and schedule/execute upload deletion."""
    if not raw_bytes:
        raise ApiServiceError(400, "empty_upload", "Uploaded screenshot is empty.")
    if len(raw_bytes) > container.settings.max_upload_bytes:
        raise ApiServiceError(
            413,
            "file_too_large",
            f"File exceeds maximum limit of {container.settings.max_upload_mb} MB.",
        )

    suffix = Path(filename or "screenshot.png").suffix.lower()
    if suffix not in {".jpg", ".jpeg", ".png"} or (
        content_type and content_type.lower() not in container.settings.allowed_image_types
    ):
        raise ApiServiceError(
            415,
            "unsupported_media_type",
            "Only JPEG and PNG screenshots are supported for OCR.",
        )

    temp_path = container.uploads_dir / f"ocr_{uuid.uuid4().hex[:12]}{suffix}"
    try:
        temp_path.write_bytes(raw_bytes)
        with Image.open(temp_path) as probe:
            probe.verify()
        result = extract_text_from_image(
            temp_path,
            language=language,
            use_mock_fallback=container.settings.use_mock_worker,
        )
        return OcrResponse(
            text=result.text,
            language=result.language,
            engine=result.engine,
            is_mock=result.is_mock,
        )
    except (UnidentifiedImageError, OSError) as exc:
        raise ApiServiceError(400, "invalid_image", "Invalid or corrupted image file.") from exc
    except OcrEngineUnavailableError as exc:
        raise ApiServiceError(503, "ocr_unavailable", str(exc)) from exc
    finally:
        container.cleanup.schedule_delete(temp_path)
