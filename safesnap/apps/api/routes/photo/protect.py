"""Routes for photo protection upload and temporary artifact retrieval."""
from pathlib import Path
import uuid

from fastapi import APIRouter, BackgroundTasks, File, Request, UploadFile
from fastapi.responses import FileResponse
from PIL import Image, UnidentifiedImageError

from apps.api.config import AppContainer
from apps.api.models.photo_schemas import ProtectResponse
from apps.api.services.photo.exif_strip import strip_exif
from apps.api.services.photo.hashing import sha256_file
from apps.api.services.photo.pipeline import process_protection_job
from apps.api.services.photo.resize import resize_image
from apps.api.services.scam.ocr_service import ApiServiceError

router = APIRouter()

_ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png"}
_ALLOWED_ARTIFACTS = {"original.png", "protected.png", "diff_map.png"}


def _validate_image_upload(
    container: AppContainer,
    raw_bytes: bytes,
    filename: str,
    content_type: str,
) -> str:
    if not raw_bytes:
        raise ApiServiceError(400, "empty_upload", "Uploaded image is empty.")
    if len(raw_bytes) > container.settings.max_upload_bytes:
        raise ApiServiceError(
            413,
            "file_too_large",
            f"File exceeds maximum limit of {container.settings.max_upload_mb} MB.",
        )

    suffix = Path(filename or "upload.png").suffix.lower()
    if suffix not in _ALLOWED_EXTENSIONS:
        raise ApiServiceError(
            415,
            "unsupported_media_type",
            "Only .jpg, .jpeg, and .png images are supported.",
        )

    ct = (content_type or "").lower()
    if ct and ct not in container.settings.allowed_image_types:
        raise ApiServiceError(
            415,
            "unsupported_media_type",
            f"Unsupported image content type: {ct}.",
        )
    return suffix


@router.post("/protect", response_model=ProtectResponse)
async def protect_image(
    request: Request,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
) -> ProtectResponse:
    """Strip EXIF, resize to 512-768 px, hash original, queue protection job, delete upload."""
    container: AppContainer = request.app.state.container
    raw_bytes = await file.read()
    await file.close()

    suffix = _validate_image_upload(
        container=container,
        raw_bytes=raw_bytes,
        filename=file.filename or "",
        content_type=file.content_type or "",
    )

    job_id = uuid.uuid4().hex[:12]
    temp_upload = container.uploads_dir / f"{job_id}_raw{suffix}"
    job_dir = container.artifacts_dir / job_id
    job_dir.mkdir(parents=True, exist_ok=True)
    normalized_original = job_dir / "original.png"

    try:
        temp_upload.write_bytes(raw_bytes)
        with Image.open(temp_upload) as probe:
            probe.verify()
        strip_exif(temp_upload, normalized_original, output_format="PNG")
        resize_image(normalized_original, normalized_original, min_dim=512, max_dim=768)
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ApiServiceError(400, "invalid_image", "Invalid or corrupted image file.") from exc
    finally:
        # Delete the raw user upload after normalization (never retained).
        container.cleanup.schedule_delete(temp_upload, delay_seconds=0.0)

    original_sha256 = sha256_file(normalized_original)
    container.job_store.create_job(job_id=job_id, status="queued")
    background_tasks.add_task(
        process_protection_job,
        container,
        job_id,
        normalized_original,
        original_sha256,
    )
    return ProtectResponse(job_id=job_id, status="queued")


@router.get("/artifacts/{job_id}/{filename}")
def get_artifact(job_id: str, filename: str, request: Request) -> FileResponse:
    """Serve temporary original, protected, or difference-map PNG artifacts."""
    container: AppContainer = request.app.state.container
    if job_id in {"finder", "edits"}:
        if not filename.endswith(".png") or "/" in filename or "\\" in filename or ".." in filename:
            raise ApiServiceError(404, "artifact_not_found", "Artifact not found.")
        target = container.artifacts_dir / job_id / filename
    else:
        if filename not in _ALLOWED_ARTIFACTS or "/" in job_id or "\\" in job_id or ".." in job_id:
            raise ApiServiceError(404, "artifact_not_found", "Artifact not found.")
        target = container.artifacts_dir / job_id / filename

    if not target.is_file():
        raise ApiServiceError(404, "artifact_not_found", "Artifact not found.")
    return FileResponse(path=target, media_type="image/png")
