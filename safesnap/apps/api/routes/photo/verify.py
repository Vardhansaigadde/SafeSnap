"""Route for POST /api/photo/verify (manifest -> 32-bit watermark -> pHash fingerprint)."""
from pathlib import Path
import uuid

from fastapi import APIRouter, File, Request, UploadFile
from PIL import Image, UnidentifiedImageError

from apps.api.config import AppContainer
from apps.api.models.photo_schemas import VerifyResponse
from apps.api.routes.photo.protect import _validate_image_upload
from apps.api.services.scam.ocr_service import ApiServiceError
from packages.photo.provenance.verify import verify_image

router = APIRouter()


@router.post("/verify", response_model=VerifyResponse)
async def verify_photo_policy(
    request: Request,
    file: UploadFile = File(...),
) -> VerifyResponse:
    """Verify embedded policy manifest, 32-bit watermark ID, or pHash fingerprint."""
    container: AppContainer = request.app.state.container
    raw_bytes = await file.read()
    await file.close()

    suffix = _validate_image_upload(
        container=container,
        raw_bytes=raw_bytes,
        filename=file.filename or "",
        content_type=file.content_type or "",
    )

    temp_path = container.uploads_dir / f"verify_{uuid.uuid4().hex[:12]}{suffix}"
    try:
        temp_path.write_bytes(raw_bytes)
        with Image.open(temp_path) as probe:
            probe.verify()

        result = verify_image(
            temp_path,
            registry=container.policy_registry,
            public_keys=[container.policy_signer.public_key],
            max_phash_distance=container.settings.phash_threshold,
            enable_fingerprint_fallback=container.settings.fingerprint_fallback,
        )
        return VerifyResponse(**result.to_dict())
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ApiServiceError(400, "invalid_image", "Invalid or corrupted image file.") from exc
    finally:
        # Never retain uploaded verification images.
        container.cleanup.schedule_delete(temp_path, delay_seconds=0.0)
